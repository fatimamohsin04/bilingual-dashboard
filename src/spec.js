/* Turns the checked data into everything a chart section needs: titles,
   descriptions, the summary text written from the numbers, point labels, table
   cells and axis scales. Nothing here draws; charts.js and sections.js do that.
   Each value keeps its raw number (value) next to the text shown to the reader
   (text), so tests can compare the two with the source file. */
(function (root, factory) {
  'use strict';
  var deps = typeof module === 'object' && module.exports
    ? {
        format: require('./format.js'),
        i18n: require('./i18n.js'),
        stats: require('./stats.js'),
        keys: require('./keys.js')
      }
    : { format: root.BD.format, i18n: root.BD.i18n, stats: root.BD.stats, keys: root.BD.keys };
  var api = factory(deps);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.BD = root.BD || {};
    root.BD.spec = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (deps) {
  'use strict';

  var PERCENT_DIGITS = 1;
  var SHARE_DIGITS = 2;
  var DECIMALS_NIGHTS = 1;
  var MAX_TICK_INTERVALS = 5;

  function buildSpec(data, lang, digits) {
    var fmt = deps.format.makeFormatter(lang, digits);
    var stats = deps.stats;
    var rows = data.rows;
    var first = rows[0];
    var last = rows[rows.length - 1];
    var count = rows.length;
    var qFirst = fmt.quarter(first.quarter);
    var qLast = fmt.quarter(last.quarter);
    var rtl = fmt.dir === 'rtl';

    function tt(key, values) {
      return deps.i18n.t(lang, key, values);
    }
    function position(index, total) {
      return tt('chart.pos', { pos: fmt.integer(index + 1), n: fmt.integer(total) });
    }
    function ppText(delta, places) {
      return delta === 0 ? tt('change.none') : fmt.signedDecimal(delta, places) + ' ' + tt('unit.pp');
    }

    var categories = rows.map(function (row) {
      return {
        key: row.quarter,
        label: fmt.quarter(row.quarter),
        lines: fmt.quarterLines(row.quarter, false),
        compactLines: fmt.quarterLines(row.quarter, true)
      };
    });

    var common = {
      timeDir: tt('chart.timeDir.' + fmt.dir),
      startEdge: tt('chart.edge.' + (rtl ? 'right' : 'left')),
      from: qFirst,
      to: qLast,
      n: fmt.integer(count)
    };

    /* ---------- line charts: occupancy and average stay ---------- */
    function lineChart(config) {
      var seriesDefs = [
        { id: 's1', name: tt('series.hotel'), key: config.keys[0] },
        { id: 's2', name: tt('series.apartment'), key: config.keys[1] }
      ];
      var all = [];
      seriesDefs.forEach(function (def) {
        def.values = rows.map(function (row) {
          return row[def.key];
        });
        all = all.concat(def.values);
      });
      var lo = config.zeroBased ? 0 : Math.min.apply(null, all);
      var scale = stats.niceTicks(lo, Math.max.apply(null, all), MAX_TICK_INTERVALS);
      var series = seriesDefs.map(function (def) {
        var texts = def.values.map(config.valueText);
        var fulls = def.values.map(config.fullText);
        return {
          id: def.id,
          name: def.name,
          values: def.values,
          texts: texts,
          fulls: fulls,
          labels: def.values.map(function (value, p) {
            var label = tt('lbl.line', { series: def.name, q: categories[p].label, value: fulls[p] });
            return label + '. ' + position(p, count);
          })
        };
      });
      var summaryParts = series.map(function (s) {
        var delta = config.delta(s.values[0], s.values[count - 1]);
        var ends = { name: s.name, v0: s.fulls[0], q0: qFirst, v1: s.fulls[count - 1], q1: qLast };
        var sentence =
          delta === 0
            ? tt('sum.line.same', ends)
            : tt('sum.line.moved', Object.assign({ delta: config.deltaText(delta) }, ends));
        var ex = stats.extremes(s.values);
        if (s.values[ex.minIndex] !== s.values[ex.maxIndex]) {
          sentence +=
            ' ' +
            tt('sum.line.range', {
              qmin: categories[ex.minIndex].label,
              vmin: s.fulls[ex.minIndex],
              qmax: categories[ex.maxIndex].label,
              vmax: s.fulls[ex.maxIndex]
            });
        }
        return sentence;
      });
      return {
        id: config.id,
        kind: 'line',
        title: tt(config.id + '.title'),
        question: tt(config.id + '.question'),
        unit: tt(config.id + '.unit'),
        desc: tt(config.id + '.desc', Object.assign({ lo: config.scaleText(scale.min), hi: config.scaleText(scale.max) }, common)),
        summary: summaryParts.join(' '),
        help: tt('chart.help.grid'),
        axisNote: config.zeroBased ? null : tt('chart.axisNote', { lo: config.scaleText(scale.min) }),
        axisUnit: config.axisUnit || null,
        categories: categories,
        series: series,
        scale: scale,
        tickText: config.tickText,
        legend: series.map(function (s) {
          return { id: s.id, name: s.name };
        }),
        nav: { kind: 'grid', series: series.length, points: count },
        table: {
          caption: tt('chart.tableCaption', { title: tt(config.id + '.title') }),
          unit: tt(config.id + '.unit'),
          columns: [tt('col.quarter')].concat(series.map(function (s) { return s.name; })),
          rows: categories.map(function (c, p) {
            return {
              header: c.label,
              cells: series.map(function (s) {
                return { text: s.texts[p], value: s.values[p] };
              })
            };
          })
        }
      };
    }

    var occupancy = lineChart({
      id: 'occupancy',
      keys: ['hotel_occupancy_pct', 'apartment_occupancy_pct'],
      zeroBased: false,
      valueText: function (v) { return fmt.percent(v, PERCENT_DIGITS); },
      fullText: function (v) { return fmt.percent(v, PERCENT_DIGITS); },
      delta: function (a, b) { return stats.percentagePointChange(a, b); },
      deltaText: function (d) { return ppText(d, PERCENT_DIGITS); },
      scaleText: function (v) { return fmt.percent(v, 0); },
      tickText: function (v) { return fmt.percent(v, 0); }
    });

    var stay = lineChart({
      id: 'stay',
      keys: ['hotel_stay_nights', 'apartment_stay_nights'],
      zeroBased: true,
      valueText: function (v) { return fmt.decimal(v, DECIMALS_NIGHTS); },
      fullText: function (v) { return fmt.decimal(v, DECIMALS_NIGHTS) + ' ' + tt('unit.nights'); },
      delta: function (a, b) { return stats.difference(a, b); },
      deltaText: function (d) { return fmt.signedDecimal(d, DECIMALS_NIGHTS) + ' ' + tt('unit.nights'); },
      scaleText: function (v) { return fmt.integer(v); },
      tickText: function (v) { return fmt.integer(v); },
      axisUnit: tt('stay.axis')
    });

    /* ---------- stacked bars: employees ---------- */
    var totals = rows.map(function (r) { return r.total_employees; });
    var empScale = stats.niceTicks(0, Math.max.apply(null, totals), MAX_TICK_INTERVALS);
    var t0 = first.total_employees;
    var t1 = last.total_employees;
    var employees = {
      id: 'employees',
      kind: 'stack',
      title: tt('employees.title'),
      question: tt('employees.question'),
      unit: tt('employees.unit'),
      desc: tt('employees.desc', Object.assign({ edge: common.startEdge, lo: fmt.integer(empScale.min), hi: fmt.integer(empScale.max) }, common)),
      summary: tt('sum.employees', {
        t0: fmt.integer(t0),
        q0: qFirst,
        t1: fmt.integer(t1),
        q1: qLast,
        dt: fmt.signedInteger(t1 - t0),
        dtp: fmt.signedPercent(stats.percentChange(t0, t1), PERCENT_DIGITS),
        ds: fmt.signedInteger(last.saudi_employees - first.saudi_employees),
        dn: fmt.signedInteger(last.non_saudi_employees - first.non_saudi_employees)
      }),
      help: tt('chart.help.list'),
      axisNote: null,
      categories: categories,
      series: [
        { id: 's1', name: tt('series.saudi') },
        { id: 's2', name: tt('series.nonsaudi') },
        { id: 's3', name: tt('series.total') }
      ],
      scale: empScale,
      tickText: function (v) { return fmt.compact(v); },
      legend: [
        { id: 's1', name: tt('series.saudi') },
        { id: 's2', name: tt('series.nonsaudi') }
      ],
      points: rows.map(function (row, i) {
        var a = { value: row.saudi_employees, text: fmt.integer(row.saudi_employees) };
        var b = { value: row.non_saudi_employees, text: fmt.integer(row.non_saudi_employees) };
        var c = { value: row.total_employees, text: fmt.integer(row.total_employees) };
        return {
          quarter: row.quarter,
          saudi: a,
          nonsaudi: b,
          total: c,
          label:
            tt('lbl.stack', { q: categories[i].label, a: a.text, b: b.text, c: c.text }) + '. ' + position(i, count)
        };
      }),
      nav: { kind: 'list', count: count },
      table: {
        caption: tt('chart.tableCaption', { title: tt('employees.title') }),
        unit: tt('employees.unit'),
        columns: [tt('col.quarter'), tt('series.saudi'), tt('series.nonsaudi'), tt('col.total')],
        rows: rows.map(function (row, i) {
          return {
            header: categories[i].label,
            cells: [
              { text: fmt.integer(row.saudi_employees), value: row.saudi_employees },
              { text: fmt.integer(row.non_saudi_employees), value: row.non_saudi_employees },
              { text: fmt.integer(row.total_employees), value: row.total_employees }
            ]
          };
        })
      }
    };

    /* ---------- 100 percent bars: Saudi share ---------- */
    var shares = rows.map(function (r) { return r.saudi_share_pct; });
    var shareEx = stats.extremes(shares);
    var shareShape = stats.trendShape(shares);
    var shareDelta = stats.percentagePointChange(shares[0], shares[count - 1], SHARE_DIGITS);
    var share = {
      id: 'share',
      kind: 'share',
      title: tt('share.title'),
      question: tt('share.question'),
      unit: tt('share.unit'),
      desc: tt('share.desc', Object.assign({ edge: common.startEdge }, common)),
      summary: tt('sum.share', {
        s0: fmt.percent(shares[0], SHARE_DIGITS),
        q0: qFirst,
        s1: fmt.percent(shares[count - 1], SHARE_DIGITS),
        q1: qLast,
        d: ppText(shareDelta, SHARE_DIGITS),
        shape: tt('sum.share.' + (shareShape === 'rising' ? 'rising' : shareShape === 'falling' ? 'falling' : 'mixed')),
        qmax: categories[shareEx.maxIndex].label,
        smax: fmt.percent(shares[shareEx.maxIndex], SHARE_DIGITS),
        qmin: categories[shareEx.minIndex].label,
        smin: fmt.percent(shares[shareEx.minIndex], SHARE_DIGITS)
      }),
      help: tt('chart.help.list'),
      axisNote: null,
      categories: categories,
      series: [
        { id: 's1', name: tt('series.saudi') },
        { id: 's2', name: tt('series.nonsaudi') }
      ],
      scale: { min: 0, max: 100, step: 25, ticks: [0, 25, 50, 75, 100] },
      tickText: function (v) { return fmt.percent(v, 0); },
      legend: [
        { id: 's1', name: tt('series.saudi') },
        { id: 's2', name: tt('series.nonsaudi') }
      ],
      points: rows.map(function (row, i) {
        var a = { value: row.saudi_share_pct, text: fmt.percent(row.saudi_share_pct, SHARE_DIGITS) };
        var b = { value: row.non_saudi_share_pct, text: fmt.percent(row.non_saudi_share_pct, SHARE_DIGITS) };
        return {
          quarter: row.quarter,
          saudi: a,
          nonsaudi: b,
          label: tt('lbl.share', { q: categories[i].label, a: a.text, b: b.text }) + '. ' + position(i, count)
        };
      }),
      nav: { kind: 'list', count: count },
      table: {
        caption: tt('chart.tableCaption', { title: tt('share.title') }),
        unit: tt('share.unit'),
        columns: [tt('col.quarter'), tt('col.saudiShare'), tt('col.nonSaudiShare')],
        rows: rows.map(function (row, i) {
          return {
            header: categories[i].label,
            cells: [
              { text: fmt.percent(row.saudi_share_pct, SHARE_DIGITS), value: row.saudi_share_pct },
              { text: fmt.percent(row.non_saudi_share_pct, SHARE_DIGITS), value: row.non_saudi_share_pct }
            ]
          };
        })
      }
    };

    /* ---------- diverging bars: change from first to last quarter ---------- */
    var groups = [
      { id: 'total', style: 's3', name: tt('series.total'), key: 'total_employees' },
      { id: 'saudi', style: 's1', name: tt('series.saudi'), key: 'saudi_employees' },
      { id: 'nonsaudi', style: 's2', name: tt('series.nonsaudi'), key: 'non_saudi_employees' }
    ].map(function (g) {
      var from = first[g.key];
      var to = last[g.key];
      var pct = stats.percentChange(from, to);
      return {
        id: g.id,
        style: g.style,
        name: g.name,
        from: { value: from, text: fmt.integer(from) },
        to: { value: to, text: fmt.integer(to) },
        change: { value: to - from, text: fmt.signedInteger(to - from) },
        percent: { value: pct, text: fmt.signedPercent(pct, PERCENT_DIGITS) }
      };
    });
    var pcts = groups.map(function (g) { return g.percent.value; });
    var changeScale = stats.niceTicks(Math.min(0, Math.min.apply(null, pcts)), Math.max(0, Math.max.apply(null, pcts)), MAX_TICK_INTERVALS);
    var change = {
      id: 'change',
      kind: 'change',
      title: tt('change.title'),
      question: tt('change.question'),
      unit: tt('change.unit'),
      desc: tt('change.desc', {
        n: fmt.integer(groups.length),
        from: qFirst,
        to: qLast,
        pos: tt('chart.side.' + (rtl ? 'left' : 'right')),
        neg: tt('chart.side.' + (rtl ? 'right' : 'left'))
      }),
      summary: tt('sum.change', {
        q0: qFirst,
        q1: qLast,
        t: groups[0].percent.text,
        s: groups[1].percent.text,
        n: groups[2].percent.text
      }),
      help: tt('chart.help.list'),
      axisNote: null,
      scale: changeScale,
      tickText: function (v) { return fmt.signedPercent(v, 0); },
      legend: [],
      points: groups.map(function (g, i) {
        return Object.assign({}, g, {
          label:
            tt('lbl.change', { group: g.name, pct: g.percent.text, a: g.from.text, b: g.to.text }) +
            '. ' +
            position(i, groups.length)
        });
      }),
      nav: { kind: 'list', count: groups.length },
      table: {
        caption: tt('chart.tableCaption', { title: tt('change.title') }),
        unit: tt('change.unit'),
        columns: [
          tt('col.group'),
          tt('col.at', { q: qFirst }),
          tt('col.at', { q: qLast }),
          tt('col.changePeople'),
          tt('col.changePercent')
        ],
        rows: groups.map(function (g) {
          return {
            header: g.name,
            cells: [
              { text: g.from.text, value: g.from.value },
              { text: g.to.text, value: g.to.value },
              { text: g.change.text, value: g.change.value },
              { text: g.percent.text, value: g.percent.value }
            ]
          };
        })
      }
    };

    /* ---------- key figures ---------- */
    function keyFigure(id, label, delta, headline, detail, extra) {
      var dir = stats.direction(delta);
      return {
        id: id,
        label: label,
        direction: dir,
        arrow: dir === 'up' ? '▲' : dir === 'down' ? '▼' : '▬',
        directionWord: tt('dir.' + dir),
        headline: headline,
        detail: detail,
        extra: extra || null,
        delta: delta
      };
    }
    var hotelDelta = stats.percentagePointChange(first.hotel_occupancy_pct, last.hotel_occupancy_pct);
    var aptDelta = stats.percentagePointChange(first.apartment_occupancy_pct, last.apartment_occupancy_pct);
    var employeeChange = last.total_employees - first.total_employees;
    var keyFigures = [
      keyFigure('hotel', tt('kf.hotel'), hotelDelta, ppText(hotelDelta, PERCENT_DIGITS),
        tt('kf.fromTo', { a: fmt.percent(first.hotel_occupancy_pct, PERCENT_DIGITS), qa: qFirst, b: fmt.percent(last.hotel_occupancy_pct, PERCENT_DIGITS), qb: qLast })),
      keyFigure('apartment', tt('kf.apartment'), aptDelta, ppText(aptDelta, PERCENT_DIGITS),
        tt('kf.fromTo', { a: fmt.percent(first.apartment_occupancy_pct, PERCENT_DIGITS), qa: qFirst, b: fmt.percent(last.apartment_occupancy_pct, PERCENT_DIGITS), qb: qLast })),
      keyFigure('employees', tt('kf.employees'), employeeChange,
        fmt.signedPercent(stats.percentChange(first.total_employees, last.total_employees), PERCENT_DIGITS),
        tt('kf.fromTo', { a: fmt.integer(first.total_employees), qa: qFirst, b: fmt.integer(last.total_employees), qb: qLast }),
        fmt.signedInteger(employeeChange) + ' ' + tt('unit.people')),
      keyFigure('share', tt('kf.share'), shareDelta, ppText(shareDelta, SHARE_DIGITS),
        tt('kf.fromTo', { a: fmt.percent(first.saudi_share_pct, SHARE_DIGITS), qa: qFirst, b: fmt.percent(last.saudi_share_pct, SHARE_DIGITS), qb: qLast }))
    ];

    /* ---------- source and limits ---------- */
    var source = data.source;
    var figureRefs = Object.keys(source.columns).map(function (measure) {
      var match = /^Figure (\d+), page (\d+)$/.exec(source.columns[measure]);
      if (!match) throw new RangeError('Unexpected figure reference: ' + source.columns[measure]);
      return { measure: measure, fig: Number(match[1]), page: Number(match[2]), original: source.columns[measure] };
    });
    var figureNumbers = [];
    figureRefs.forEach(function (ref) {
      if (figureNumbers.indexOf(ref.fig) < 0) figureNumbers.push(ref.fig);
    });
    figureNumbers.sort(function (a, b) { return a - b; });
    var figs = new Intl.ListFormat(fmt.locale, { type: 'conjunction' }).format(figureNumbers.map(function (n) { return fmt.integer(n); }));
    var english = lang === 'en';
    var sourceSpec = {
      title: tt('src.title'),
      publisher: english ? source.publisher : tt('src.publisherName'),
      publication: source.title,
      url: source.url,
      retrieved: fmt.date(source.retrieved),
      scope: english ? source.scope : tt('src.scopeText', { from: qFirst, to: qLast }),
      method: english ? source.method : tt('src.methodText', { figs: figs }),
      check: english ? source.retrieval_note : tt('src.checkText'),
      reuse: english ? source.reuse : tt('src.reuseText'),
      measuresNote: tt('src.measures'),
      figures: figureRefs.map(function (ref) {
        return {
          measure: tt('src.measure.' + ref.measure),
          text: english ? ref.original : tt('src.figure', { fig: fmt.integer(ref.fig), page: fmt.integer(ref.page) })
        };
      }),
      limits: [
        tt('limit.city'),
        tt('limit.stock'),
        tt('limit.average'),
        tt('limit.cause'),
        tt('limit.count', { count: fmt.integer(count) }),
        tt('limit.pp'),
        tt('limit.aggregate'),
        tt('limit.figure3'),
        tt('limit.recent'),
        tt('limit.vacancies')
      ]
    };

    /* ---------- keyboard help, from the same table the handler uses ---------- */
    var keyboard = deps.keys.KEYMAP.map(function (entry) {
      return { id: entry.id, scope: entry.scope, keys: entry.keys[fmt.dir].slice(), text: tt('kb.' + entry.id) };
    });

    var allCharts = [occupancy, stay, employees, share, change];
    allCharts.forEach(function (chart) {
      chart.table.region = tt('chart.tableRegion', { title: chart.title });
    });

    return {
      lang: lang,
      digits: digits,
      dir: fmt.dir,
      ui: {
        showTable: tt('chart.showTable'),
        hideTable: tt('chart.hideTable'),
        legend: tt('chart.legend'),
        statusIdle: tt('chart.statusIdle')
      },
      page: {
        title: tt('page.title', { from: qFirst, to: qLast }),
        h1: tt('page.h1'),
        lede: tt('page.lede', { from: qFirst, to: qLast }),
        skip: tt('page.skip')
      },
      keyFiguresTitle: tt('kf.title', { from: qFirst, to: qLast }),
      keyFiguresNote: tt('kf.note'),
      keyFigures: keyFigures,
      charts: allCharts,
      source: sourceSpec,
      sourceLabels: {
        publisher: tt('src.publisher'),
        publication: tt('src.publication'),
        retrieved: tt('src.retrieved'),
        scope: tt('src.scope'),
        method: tt('src.method'),
        check: tt('src.check'),
        reuse: tt('src.reuse'),
        figures: tt('src.figures'),
        link: tt('src.link'),
        limits: tt('src.limits')
      },
      keyboardTitle: tt('kb.title'),
      keyboardIntro: tt('kb.intro'),
      keyboardHead: { key: tt('kb.key'), does: tt('kb.does'), or: tt('kb.or') },
      keyboard: keyboard,
      about: { title: tt('about.title'), text: tt('about.text') }
    };
  }

  return { buildSpec: buildSpec, PERCENT_DIGITS: PERCENT_DIGITS, SHARE_DIGITS: SHARE_DIGITS };
});
