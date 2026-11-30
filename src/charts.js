/* Draws the charts as SVG text. Every function is pure: spec and width in,
   markup out, so the Node tests can read the drawing without a browser.
   Layout is worked out in logical x (distance from the inline start edge) and
   turned into screen x at the end. In right-to-left pages the start edge is the
   right edge, so the time axis and the bars start on the right and the value
   axis sits on the right. Text anchors are physical ('start' is the left).
   Colours are never written here: classes pick CSS variables. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.BD = root.BD || {};
    root.BD.charts = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var FONT = 12;
  var LINE_HEIGHT = 14;
  var MIN_WIDTH = 280;
  var HIT_RADIUS = 22;
  var RING_RADIUS = 14;
  var COMPACT_PITCH = 78;

  function esc(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function n(x) {
    var r = Math.round(x * 100) / 100;
    return String(r === 0 ? 0 : r);
  }

  /* Rough text width in px, used to place label plates and to keep tick labels
     apart. Marks and diacritics have no width; punctuation is narrow. */
  function textWidth(text, size) {
    var units = 0;
    for (var i = 0; i < text.length; i += 1) {
      var ch = text[i];
      if (/[ً-ٟ‎‏؜‪-‮]/.test(ch)) continue;
      if (/[\s.,:;٫٬،'’]/.test(ch)) units += 0.34;
      else if (/[%٪]/.test(ch)) units += 0.95;
      else if (/[+\-−]/.test(ch)) units += 0.6;
      else units += 0.62;
    }
    return units * (size || FONT);
  }

  function context(spec, opts) {
    var width = Math.max(MIN_WIDTH, Math.round(opts.width));
    var rtl = opts.dir === 'rtl';
    return {
      spec: spec,
      W: width,
      rtl: rtl,
      active: opts.activeIndex || 0,
      /* logical x -> screen x */
      px: function (lx) {
        return rtl ? width - lx : lx;
      },
      /* anchor for text that should sit at the logical start / end of its position */
      anchorStart: rtl ? 'end' : 'start',
      anchorEnd: rtl ? 'start' : 'end'
    };
  }

  function patternDefs(id) {
    return (
      '<defs>' +
      '<pattern id="' + id + '-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<rect class="pat-bg" width="7" height="7"/><rect class="pat-s2" width="3" height="7"/></pattern>' +
      '<pattern id="' + id + '-dots" width="7" height="7" patternUnits="userSpaceOnUse">' +
      '<rect class="pat-bg" width="7" height="7"/><circle class="pat-s3" cx="3.5" cy="3.5" r="1.9"/></pattern>' +
      '</defs>'
    );
  }

  function fillFor(style, id) {
    if (style === 's2') return ' fill="url(#' + id + '-hatch)"';
    if (style === 's3') return ' fill="url(#' + id + '-dots)"';
    return '';
  }

  function svgOpen(c, height) {
    var spec = c.spec;
    return (
      '<svg class="chart-svg ' + spec.kind + '" role="group" focusable="false"' +
      ' aria-labelledby="' + spec.id + '-title"' +
      ' aria-describedby="' + spec.id + '-desc ' + spec.id + '-summary ' + spec.id + '-help"' +
      ' viewBox="0 0 ' + c.W + ' ' + height + '" width="' + c.W + '" height="' + height + '"' +
      ' data-chart="' + spec.id + '" data-width="' + c.W + '" data-dir="' + (c.rtl ? 'rtl' : 'ltr') + '">' +
      '<title id="' + spec.id + '-title">' + esc(spec.title) + '</title>' +
      '<desc id="' + spec.id + '-desc">' + esc(spec.desc) + '</desc>' +
      patternDefs(spec.id)
    );
  }

  function pointOpen(c, index, label, extra) {
    return (
      '<g class="pt' + (extra && extra.cls ? ' ' + extra.cls : '') + '" role="img" tabindex="' + (index === c.active ? 0 : -1) + '"' +
      ' aria-label="' + esc(label) + '" data-chart="' + c.spec.id + '" data-index="' + index + '"' +
      ((extra && extra.attrs) || '') + '>'
    );
  }

  function text(cls, x, y, anchor, content, value) {
    return (
      '<text class="' + cls + '" x="' + n(x) + '" y="' + n(y) + '" text-anchor="' + anchor + '" font-size="' + FONT + '"' +
      (value === undefined ? '' : ' data-value="' + value + '"') + '>' + esc(content) + '</text>'
    );
  }

  /* A value label on a plate that matches the page surface, so the text keeps
     its contrast over bars, patterns and lines. */
  function plate(c, centerX, baselineY, content, value, cls) {
    var w = Math.ceil(textWidth(content, FONT)) + 10;
    return (
      '<rect class="plate" x="' + n(centerX - w / 2) + '" y="' + n(baselineY - FONT) + '" width="' + w + '" height="' + (FONT + 6) + '" rx="3"/>' +
      text(cls || 'vlabel', centerX, baselineY, 'middle', content, value)
    );
  }

  function barRect(c, la, lb, y, h, style) {
    var a = c.px(la);
    var b = c.px(lb);
    var x = Math.min(a, b);
    var w = Math.abs(b - a);
    return '<rect class="bar ' + style + '"' + fillFor(style, c.spec.id) + ' x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + h + '"/>';
  }

  /* Keeps every k-th tick label so labels do not touch. Gridlines stay. */
  function visibleTickIndexes(ticks, texts, pitchPx) {
    var widest = 0;
    texts.forEach(function (t) {
      widest = Math.max(widest, textWidth(t, FONT));
    });
    var k = Math.max(1, Math.ceil((widest + 12) / Math.max(1, pitchPx)));
    var out = [];
    for (var i = 0; i < ticks.length; i += k) out.push(i);
    return out;
  }

  /* ------------------------------------------------------------------ */
  function renderLine(c) {
    var spec = c.spec;
    var cats = spec.categories;
    var scale = spec.scale;
    var tickTexts = scale.ticks.map(spec.tickText);
    var tickWidth = 0;
    tickTexts.forEach(function (t) {
      tickWidth = Math.max(tickWidth, textWidth(t, FONT));
    });
    var x0 = Math.ceil(tickWidth) + 12;
    var x1 = c.W - 14;
    var plotW = x1 - x0;
    var pitch = plotW / cats.length;
    var compact = pitch < COMPACT_PITCH;
    var lineSets = cats.map(function (cat) {
      return compact ? cat.compactLines : cat.lines;
    });
    var maxLines = Math.max.apply(null, lineSets.map(function (l) { return l.length; }));
    var plotH = c.W < 480 ? 200 : 250;
    var y0 = spec.axisUnit ? 26 : 10;
    var y1 = y0 + plotH;
    var padY = 18;
    var H = y1 + 12 + maxLines * LINE_HEIGHT + 8;

    function X(i) { return x0 + (i + 0.5) * pitch; }
    function Y(v) { return y1 - padY - ((v - scale.min) / (scale.max - scale.min)) * (plotH - 2 * padY); }

    var out = svgOpen(c, H);
    if (spec.axisUnit) out += text('axis-unit', c.px(0), 12, c.anchorStart, spec.axisUnit);

    scale.ticks.forEach(function (t, i) {
      var y = Y(t);
      var baseline = i === 0;
      out += '<line class="' + (baseline ? 'axis' : 'grid') + '" x1="' + n(c.px(x0)) + '" x2="' + n(c.px(x1)) + '" y1="' + n(y) + '" y2="' + n(y) + '"/>';
      out += text('tick', c.px(x0 - 6), y + 4, c.anchorEnd, tickTexts[i]);
    });

    lineSets.forEach(function (lines, i) {
      lines.forEach(function (line, li) {
        out += text('tick cat', c.px(X(i)), y1 + 16 + li * LINE_HEIGHT, 'middle', line);
      });
    });

    spec.series.forEach(function (s, si) {
      var coords = s.values.map(function (v, p) {
        return n(c.px(X(p))) + ',' + n(Y(v));
      });
      out += '<polyline class="line ' + s.id + '" points="' + coords.join(' ') + '"/>';
    });

    spec.series.forEach(function (s, si) {
      s.values.forEach(function (v, p) {
        var index = si * cats.length + p;
        var cx = c.px(X(p));
        var cy = Y(v);
        out += pointOpen(c, index, s.labels[p], { cls: s.id, attrs: ' data-series="' + si + '" data-point="' + p + '" data-value="' + v + '"' });
        out += '<circle class="hit" cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + HIT_RADIUS + '"/>';
        out += '<circle class="ring" cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + RING_RADIUS + '"/>';
        if (si === 0) {
          out += '<circle class="marker ' + s.id + '" cx="' + n(cx) + '" cy="' + n(cy) + '" r="5.5"/>';
          out += text('vlabel', cx, cy - 12, 'middle', s.texts[p], v);
        } else {
          out +=
            '<path class="marker ' + s.id + '" d="M' + n(cx) + ' ' + n(cy - 7) + 'L' + n(cx + 7) + ' ' + n(cy) +
            'L' + n(cx) + ' ' + n(cy + 7) + 'L' + n(cx - 7) + ' ' + n(cy) + 'Z"/>';
          out += text('vlabel', cx, cy + 21, 'middle', s.texts[p], v);
        }
        out += '</g>';
      });
    });
    return out + '</svg>';
  }

  /* ------------------------------------------------------------------ */
  /* Horizontal bars: employees (stacked) and Saudi share (100 percent). */
  function renderBars(c) {
    var spec = c.spec;
    var isStack = spec.kind === 'stack';
    var cats = spec.categories;
    var scale = spec.scale;
    var compact = c.W < 420;
    var lineSets = cats.map(function (cat) {
      return compact ? cat.compactLines : cat.lines;
    });
    var catWidth = 0;
    lineSets.forEach(function (lines) {
      lines.forEach(function (line) {
        catWidth = Math.max(catWidth, textWidth(line, FONT));
      });
    });
    var maxLines = Math.max.apply(null, lineSets.map(function (l) { return l.length; }));
    var rowH = Math.max(44, maxLines * LINE_HEIGHT + 10);
    var barH = 24;
    var tickTexts = scale.ticks.map(spec.tickText);
    var tickHalf = 0;
    tickTexts.forEach(function (t) {
      tickHalf = Math.max(tickHalf, Math.ceil(textWidth(t, FONT) / 2) + 2);
    });
    var endPad = Math.max(8, tickHalf);
    if (isStack) {
      spec.points.forEach(function (p) {
        endPad = Math.max(endPad, Math.ceil(textWidth(p.total.text, FONT)) + 12);
      });
    }
    var x0 = Math.max(Math.ceil(catWidth) + 20, tickHalf);
    var x1 = c.W - endPad;
    var plotW = x1 - x0;
    var top = 6;
    var plotBottom = top + cats.length * rowH;
    var H = plotBottom + 30;

    function X(v) { return x0 + ((v - scale.min) / (scale.max - scale.min)) * plotW; }

    var out = svgOpen(c, H);
    var visible = visibleTickIndexes(scale.ticks, tickTexts, plotW / (scale.ticks.length - 1));
    scale.ticks.forEach(function (t, i) {
      var lx = X(t);
      out += '<line class="' + (i === 0 ? 'axis' : 'grid') + '" x1="' + n(c.px(lx)) + '" x2="' + n(c.px(lx)) + '" y1="' + top + '" y2="' + plotBottom + '"/>';
      if (visible.indexOf(i) >= 0) out += text('tick', c.px(lx), plotBottom + 18, 'middle', tickTexts[i]);
    });

    spec.points.forEach(function (p, i) {
      var rowTop = top + i * rowH;
      var barY = rowTop + (rowH - barH) / 2;
      var mid = barY + barH / 2;
      out += pointOpen(c, i, p.label, { attrs: ' data-point="' + i + '"' });
      out += '<rect class="hit" x="0" y="' + n(rowTop) + '" width="' + c.W + '" height="' + rowH + '"/>';
      out += '<rect class="ring" x="2" y="' + n(rowTop + 2) + '" width="' + (c.W - 4) + '" height="' + (rowH - 4) + '" rx="6"/>';
      lineSets[i].forEach(function (line, li) {
        var y = rowTop + rowH / 2 - ((lineSets[i].length - 1) * LINE_HEIGHT) / 2 + li * LINE_HEIGHT + 4;
        out += text('tick cat', c.px(8), y, c.anchorStart, line);
      });
      var firstValue = p.saudi.value;
      var secondValue = p.nonsaudi.value;
      var end = isStack ? firstValue + secondValue : 100;
      out += barRect(c, X(0), X(firstValue), barY, barH, 's1');
      out += barRect(c, X(firstValue), X(end), barY, barH, 's2');
      [
        { part: p.saudi, from: 0, to: firstValue },
        { part: p.nonsaudi, from: firstValue, to: end }
      ].forEach(function (seg) {
        var segPx = X(seg.to) - X(seg.from);
        var needed = Math.ceil(textWidth(seg.part.text, FONT)) + 16;
        if (segPx >= needed) {
          out += plate(c, c.px((X(seg.from) + X(seg.to)) / 2), mid + 4, seg.part.text, seg.part.value);
        }
      });
      if (isStack) {
        out += text('vlabel total', c.px(X(end) + 6), mid + 4, c.anchorStart, p.total.text, p.total.value);
      }
      out += '</g>';
    });
    return out + '</svg>';
  }

  /* ------------------------------------------------------------------ */
  /* Diverging bars: percent change from the first to the last quarter. */
  function renderChange(c) {
    var spec = c.spec;
    var scale = spec.scale;
    var roomNeg = 0;
    var roomPos = 0;
    spec.points.forEach(function (p) {
      var room = Math.ceil(textWidth(p.percent.text, FONT)) + 10;
      if (p.percent.value < 0) roomNeg = Math.max(roomNeg, room);
      else roomPos = Math.max(roomPos, room);
    });
    var tickTexts = scale.ticks.map(spec.tickText);
    var tickHalf = 0;
    tickTexts.forEach(function (t) {
      tickHalf = Math.max(tickHalf, Math.ceil(textWidth(t, FONT) / 2) + 2);
    });
    var x0 = Math.max(8 + roomNeg, tickHalf);
    var x1 = c.W - Math.max(8 + roomPos, tickHalf);
    var plotW = x1 - x0;
    var rowH = 60;
    var barH = 22;
    var top = 6;
    var plotBottom = top + spec.points.length * rowH;
    var H = plotBottom + 30;

    function X(v) { return x0 + ((v - scale.min) / (scale.max - scale.min)) * plotW; }

    var out = svgOpen(c, H);
    var visible = visibleTickIndexes(scale.ticks, tickTexts, plotW / (scale.ticks.length - 1));
    scale.ticks.forEach(function (t, i) {
      var lx = X(t);
      out += '<line class="' + (t === 0 ? 'zero' : 'grid') + '" x1="' + n(c.px(lx)) + '" x2="' + n(c.px(lx)) + '" y1="' + top + '" y2="' + plotBottom + '"/>';
      if (visible.indexOf(i) >= 0) out += text('tick', c.px(lx), plotBottom + 18, 'middle', tickTexts[i]);
    });

    spec.points.forEach(function (p, i) {
      var rowTop = top + i * rowH;
      var barY = rowTop + 28;
      var mid = barY + barH / 2;
      var value = p.percent.value;
      out += pointOpen(c, i, p.label, { attrs: ' data-point="' + i + '"' });
      out += '<rect class="hit" x="0" y="' + n(rowTop) + '" width="' + c.W + '" height="' + rowH + '"/>';
      out += '<rect class="ring" x="2" y="' + n(rowTop + 2) + '" width="' + (c.W - 4) + '" height="' + (rowH - 4) + '" rx="6"/>';
      out += text('rowname', c.px(8), rowTop + 18, c.anchorStart, p.name);
      out += barRect(c, X(0), X(value), barY, barH, p.style);
      var labelAt = value < 0 ? X(value) - 6 : X(value) + 6;
      out += text('vlabel', c.px(labelAt), mid + 4, value < 0 ? c.anchorEnd : c.anchorStart, p.percent.text, value);
      out += '</g>';
    });
    return out + '</svg>';
  }

  function renderSvg(spec, opts) {
    var c = context(spec, opts);
    if (spec.kind === 'line') return renderLine(c);
    if (spec.kind === 'stack' || spec.kind === 'share') return renderBars(c);
    if (spec.kind === 'change') return renderChange(c);
    throw new RangeError('Unknown chart kind: ' + spec.kind);
  }

  /* A small picture of a series for the legend: the mark that the chart uses. */
  function legendSwatch(spec, item) {
    var id = spec.id + '-lg-' + item.id;
    var style = item.id;
    var inner;
    if (spec.kind === 'line') {
      var marker =
        style === 's1'
          ? '<circle class="marker s1" cx="16" cy="9" r="5.5"/>'
          : '<path class="marker s2" d="M16 2L23 9L16 16L9 9Z"/>';
      inner = '<line class="line ' + style + '" x1="1" y1="9" x2="31" y2="9"/>' + marker;
    } else {
      inner =
        '<defs><pattern id="' + id + '-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
        '<rect class="pat-bg" width="7" height="7"/><rect class="pat-s2" width="3" height="7"/></pattern></defs>' +
        '<rect class="bar ' + style + '"' + (style === 's2' ? ' fill="url(#' + id + '-hatch)"' : '') + ' x="2" y="2" width="28" height="14"/>';
    }
    return '<svg class="swatch" aria-hidden="true" focusable="false" viewBox="0 0 32 18" width="32" height="18">' + inner + '</svg>';
  }

  return {
    FONT: FONT,
    esc: esc,
    textWidth: textWidth,
    renderSvg: renderSvg,
    legendSwatch: legendSwatch
  };
});
