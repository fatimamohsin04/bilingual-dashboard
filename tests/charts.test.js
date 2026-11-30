'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  independentRows,
  loadBrowserData,
  parseDisplayed,
  extractNumbers,
  decimalsShown,
  attrs,
  elements,
  selfClosing
} = require('./helpers.js');
const { buildSpec } = require('../src/spec.js');
const charts = require('../src/charts.js');
const sections = require('../src/sections.js');

const data = loadBrowserData();
const rows = independentRows();
const MODES = [
  ['en', 'latn'],
  ['en', 'arab'],
  ['ar', 'latn'],
  ['ar', 'arab']
];
const WIDTHS = [280, 320, 390, 520, 768, 1000];
const EPS = 1e-9;

/* ---- what the source file says, worked out here without the page's code ---- */
const q = rows.map((r) => r.quarter);
const savedTotals = rows.map((r) => r.saudi_employees + r.non_saudi_employees);
const expected = {
  occupancy: { series: [rows.map((r) => r.hotel_occupancy_pct), rows.map((r) => r.apartment_occupancy_pct)] },
  stay: { series: [rows.map((r) => r.hotel_stay_nights), rows.map((r) => r.apartment_stay_nights)] },
  employees: { saudi: rows.map((r) => r.saudi_employees), nonsaudi: rows.map((r) => r.non_saudi_employees), total: savedTotals },
  share: {
    saudi: rows.map((r, i) => (r.saudi_employees / savedTotals[i]) * 100),
    nonsaudi: rows.map((r, i) => (r.non_saudi_employees / savedTotals[i]) * 100)
  },
  change: (() => {
    const a = rows[0];
    const b = rows[rows.length - 1];
    const pct = (x, y) => ((y - x) / x) * 100;
    return [
      { from: savedTotals[0], to: savedTotals[savedTotals.length - 1], pct: pct(savedTotals[0], savedTotals[savedTotals.length - 1]) },
      { from: a.saudi_employees, to: b.saudi_employees, pct: pct(a.saudi_employees, b.saudi_employees) },
      { from: a.non_saudi_employees, to: b.non_saudi_employees, pct: pct(a.non_saudi_employees, b.non_saudi_employees) }
    ];
  })()
};

function near(actual, wanted, places) {
  return Math.abs(actual - wanted) <= 0.5 * Math.pow(10, -places) + EPS;
}

/* ---- reading the drawing ---- */
function pointGroups(svg) {
  const out = [];
  const pattern = /<g class="pt([^"]*)"([^>]*)>([\s\S]*?)<\/g>/g;
  let m;
  while ((m = pattern.exec(svg)) !== null) {
    out.push({ attrs: attrs('<g class="pt' + m[1] + '"' + m[2] + '>'), body: m[3] });
  }
  return out;
}

function texts(svg) {
  const out = [];
  const pattern = /<text class="([^"]*)" x="([^"]*)" y="([^"]*)" text-anchor="([^"]*)" font-size="([^"]*)"(?: data-value="([^"]*)")?>([^<]*)<\/text>/g;
  let m;
  while ((m = pattern.exec(svg)) !== null) {
    out.push({ cls: m[1], x: Number(m[2]), y: Number(m[3]), anchor: m[4], size: Number(m[5]), value: m[6] === undefined ? undefined : Number(m[6]), text: m[7] });
  }
  return out;
}

function box(t) {
  const w = charts.textWidth(t.text, t.size);
  const left = t.anchor === 'middle' ? t.x - w / 2 : t.anchor === 'end' ? t.x - w : t.x;
  return { left, right: left + w, top: t.y - t.size, bottom: t.y + 3 };
}

function render(chart, spec, width) {
  return charts.renderSvg(chart, { width, dir: spec.dir });
}

function chartExpectation(chart) {
  return expected[chart.id];
}

/* ---- every number in every chart equals the source figure ---- */
MODES.forEach(([lang, digits]) => {
  const spec = buildSpec(data, lang, digits);
  const place = (id) => (id === 'share' ? 2 : 1);

  WIDTHS.forEach((width) => {
    test(`[${lang}/${digits} @${width}px] line charts: points, labels and aria text equal the source`, () => {
      ['occupancy', 'stay'].forEach((id) => {
        const chart = spec.charts.find((c) => c.id === id);
        const svg = render(chart, spec, width);
        const groups = pointGroups(svg);
        assert.equal(groups.length, 2 * rows.length, id);
        groups.forEach((g) => {
          const s = Number(g.attrs['data-series']);
          const p = Number(g.attrs['data-point']);
          const want = expected[id].series[s][p];
          assert.equal(Number(g.attrs['data-value']), want, `${id} series ${s} point ${p}`);
          const labels = texts(g.body).filter((t) => t.cls.startsWith('vlabel'));
          assert.equal(labels.length, 1);
          assert.equal(labels[0].value, want);
          assert.ok(near(parseDisplayed(labels[0].text), want, 1), `${id} label ${labels[0].text} vs ${want}`);
          assert.ok(extractNumbers(g.attrs['aria-label']).some((n) => near(n, want, 1)), `${id} aria-label ${g.attrs['aria-label']}`);
        });
      });
    });

    test(`[${lang}/${digits} @${width}px] stacked bars: segments, totals and aria text equal the source`, () => {
      const chart = spec.charts.find((c) => c.id === 'employees');
      const svg = render(chart, spec, width);
      const groups = pointGroups(svg);
      assert.equal(groups.length, rows.length);
      groups.forEach((g, i) => {
        const allowed = [expected.employees.saudi[i], expected.employees.nonsaudi[i], expected.employees.total[i]];
        const labels = texts(g.body).filter((t) => t.cls.startsWith('vlabel'));
        assert.ok(labels.some((l) => l.value === allowed[2]), `total label missing for ${q[i]} at ${width}px`);
        labels.forEach((l) => {
          assert.ok(allowed.includes(l.value), `${l.value} is not a source figure for ${q[i]}`);
          assert.equal(parseDisplayed(l.text), l.value);
        });
        if (width >= 520) assert.equal(labels.length, 3, `all three labels fit at ${width}px`);
        const fromAria = extractNumbers(g.attrs['aria-label']);
        allowed.forEach((a) => assert.ok(fromAria.includes(a), `${q[i]}: ${a} missing from ${g.attrs['aria-label']}`));
        assert.equal(Number(g.attrs['data-point']), i);
      });
    });

    test(`[${lang}/${digits} @${width}px] share bars: percentages equal the source shares`, () => {
      const chart = spec.charts.find((c) => c.id === 'share');
      const svg = render(chart, spec, width);
      const groups = pointGroups(svg);
      assert.equal(groups.length, rows.length);
      groups.forEach((g, i) => {
        const labels = texts(g.body).filter((t) => t.cls.startsWith('vlabel'));
        labels.forEach((l) => {
          const want = [expected.share.saudi[i], expected.share.nonsaudi[i]].find((w) => Math.abs(w - l.value) < EPS);
          assert.notEqual(want, undefined, `${l.value} is not a source share for ${q[i]}`);
          assert.ok(near(parseDisplayed(l.text), want, 2), `${l.text} vs ${want}`);
        });
        if (width >= 520) assert.equal(labels.length, 2);
        const fromAria = extractNumbers(g.attrs['aria-label']);
        [expected.share.saudi[i], expected.share.nonsaudi[i]].forEach((w) => {
          assert.ok(fromAria.some((n) => near(n, w, 2)), `${q[i]} aria: ${g.attrs['aria-label']}`);
        });
      });
    });

    test(`[${lang}/${digits} @${width}px] change bars: percent change equals the source`, () => {
      const chart = spec.charts.find((c) => c.id === 'change');
      const svg = render(chart, spec, width);
      const groups = pointGroups(svg);
      assert.equal(groups.length, 3);
      groups.forEach((g, i) => {
        const want = expected.change[i];
        const label = texts(g.body).find((t) => t.cls.startsWith('vlabel'));
        assert.ok(Math.abs(label.value - want.pct) < EPS, `${label.value} vs ${want.pct}`);
        assert.ok(near(parseDisplayed(label.text), want.pct, 1), `${label.text} vs ${want.pct}`);
        const fromAria = extractNumbers(g.attrs['aria-label']);
        assert.ok(fromAria.includes(want.from) && fromAria.includes(want.to), g.attrs['aria-label']);
      });
    });
  });

  test(`[${lang}/${digits}] tables: every cell holds the source figure and shows it correctly rounded`, () => {
    spec.charts.forEach((chart) => {
      const html = sections.tableHtml(chart);
      const bodyRows = html.match(/<tr><th scope="row">[\s\S]*?<\/tr>/g);
      assert.equal(bodyRows.length, chart.id === 'change' ? 3 : rows.length, chart.id);
      bodyRows.forEach((row, r) => {
        const cells = [...row.matchAll(/<td data-value="([^"]*)">([^<]*)<\/td>/g)].map((m) => ({ value: Number(m[1]), text: m[2] }));
        let wanted;
        if (chart.id === 'occupancy' || chart.id === 'stay') wanted = [expected[chart.id].series[0][r], expected[chart.id].series[1][r]];
        else if (chart.id === 'employees') wanted = [expected.employees.saudi[r], expected.employees.nonsaudi[r], expected.employees.total[r]];
        else if (chart.id === 'share') wanted = [expected.share.saudi[r], expected.share.nonsaudi[r]];
        else {
          const c = expected.change[r];
          wanted = [c.from, c.to, c.to - c.from, c.pct];
        }
        assert.equal(cells.length, wanted.length, `${chart.id} row ${r}`);
        cells.forEach((cell, k) => {
          assert.ok(Math.abs(cell.value - wanted[k]) < EPS, `${chart.id} r${r} c${k}: ${cell.value} vs ${wanted[k]}`);
          assert.ok(near(parseDisplayed(cell.text), wanted[k], decimalsShown(cell.text)), `${chart.id} r${r} c${k}: shown ${cell.text}`);
          if (chart.id !== 'share' && chart.id !== 'change') assert.equal(parseDisplayed(cell.text), wanted[k], `${chart.id} shows source figure exactly`);
        });
      });
    });
  });

  test(`[${lang}/${digits}] summaries are written from the source numbers`, () => {
    const occ = spec.charts.find((c) => c.id === 'occupancy').summary;
    const n1 = extractNumbers(occ);
    [60.9, 63.0, 46.1, 54.5, 50.7, 58.0, 2.1, -3.8].forEach((v) => assert.ok(n1.some((n) => Math.abs(n - v) < EPS), `occupancy summary lacks ${v}: ${occ}`));
    const stay = spec.charts.find((c) => c.id === 'stay').summary;
    const n2 = extractNumbers(stay);
    [4.1, 5.2, 3.6, 2.2, 2.1, -0.1].forEach((v) => assert.ok(n2.some((n) => Math.abs(n - v) < EPS), `stay summary lacks ${v}: ${stay}`));
    const emp = extractNumbers(spec.charts.find((c) => c.id === 'employees').summary);
    [944299, 983253, 38954, -4344, 43298].forEach((v) => assert.ok(emp.includes(v), `employees summary lacks ${v}`));
    assert.ok(emp.some((n) => near(n, expected.change[0].pct, 1)));
    const shr = extractNumbers(spec.charts.find((c) => c.id === 'share').summary);
    [expected.share.saudi[0], expected.share.saudi[4]].forEach((v) => assert.ok(shr.some((n) => near(n, v, 2)), `share summary lacks ${v}`));
    const chg = extractNumbers(spec.charts.find((c) => c.id === 'change').summary);
    expected.change.forEach((c) => assert.ok(chg.some((n) => near(n, c.pct, 1)), `change summary lacks ${c.pct}`));
  });

  test(`[${lang}/${digits}] key figures: right numbers, and the displayed change equals the difference of the displayed ends`, () => {
    const kf = Object.fromEntries(spec.keyFigures.map((k) => [k.id, k]));
    const tenths = (x) => Math.round(x * 10) / 10;
    assert.equal(parseDisplayed(kf.hotel.headline.replace(/[^\d+\-−؜٠-٩.,٫٬]/g, '')), tenths(rows[4].hotel_occupancy_pct - rows[0].hotel_occupancy_pct));
    assert.equal(parseDisplayed(kf.apartment.headline.replace(/[^\d+\-−؜٠-٩.,٫٬]/g, '')), tenths(rows[4].apartment_occupancy_pct - rows[0].apartment_occupancy_pct));
    assert.ok(near(parseDisplayed(kf.employees.headline), expected.change[0].pct, 1));
    assert.equal(parseDisplayed(kf.employees.extra.replace(/[^\d+\-−؜٠-٩.,٫٬]/g, '')), 38954);
    const shareHead = parseDisplayed(kf.share.headline.replace(/[^\d+\-−؜٠-٩.,٫٬]/g, ''));
    assert.ok(near(shareHead, expected.share.saudi[4] - expected.share.saudi[0], 2));
    /* subtract the two numbers as they are printed in the detail line */
    const printed = extractNumbers(kf.share.detail).filter((n) => n < 100 && n > 20);
    assert.equal(printed.length, 2, kf.share.detail);
    assert.ok(Math.abs(Math.round((printed[1] - printed[0]) * 100) / 100 - shareHead) < EPS, `printed ends ${printed} vs change ${shareHead}`);
    assert.deepEqual(
      spec.keyFigures.map((k) => k.direction),
      ['up', 'down', 'up', 'down']
    );
  });
});

/* ---- structure shared by all charts ---- */
MODES.forEach(([lang, digits]) => {
  const spec = buildSpec(data, lang, digits);

  WIDTHS.forEach((width) => {
    test(`[${lang}/${digits} @${width}px] every chart has a title, a description, a table fallback and keyboard stops`, () => {
      assert.equal(spec.charts.length, 5);
      spec.charts.forEach((chart) => {
        const html = sections.chartSectionHtml(spec, chart, { width });
        const svg = /<svg class="chart-svg[\s\S]*?<\/svg>/.exec(html)[0];
        const open = attrs(/<svg[^>]*>/.exec(svg)[0]);
        const title = elements(svg, 'title');
        const desc = elements(svg, 'desc');
        assert.equal(title.length, 1, chart.id);
        assert.equal(desc.length, 1, chart.id);
        assert.ok(title[0].text.trim().length > 5 && desc[0].text.trim().length > 40, `${chart.id} title and description`);
        assert.equal(title[0].attrs.id, `${chart.id}-title`);
        assert.equal(desc[0].attrs.id, `${chart.id}-desc`);
        assert.equal(open.role, 'group');
        assert.equal(open['aria-labelledby'], `${chart.id}-title`);
        assert.ok(open['aria-describedby'].includes(`${chart.id}-desc`));
        /* the ids that aria-describedby points to exist in the section */
        open['aria-describedby'].split(' ').forEach((id) => assert.ok(html.includes(`id="${id}"`), `missing id ${id}`));

        /* text summary, live status line, toggle and table */
        assert.match(html, new RegExp(`<p class="summary" id="${chart.id}-summary">[^<]{40,}</p>`));
        assert.match(html, new RegExp(`<p class="status" id="${chart.id}-status" aria-live="polite" aria-atomic="true">[^<]+</p>`));
        const button = attrs(/<button[^>]*data-action="toggle-table"[^>]*>/.exec(html)[0]);
        assert.equal(button['aria-expanded'], 'false');
        assert.equal(button['aria-controls'], `${chart.id}-table-wrap`);
        const wrap = /<div class="table-wrap"[^>]*>/.exec(html)[0];
        assert.equal(attrs(wrap).id, `${chart.id}-table-wrap`);
        assert.ok(/ hidden>$/.test(wrap), 'the table starts hidden');
        assert.equal(attrs(wrap).role, 'region');
        assert.equal(attrs(wrap).tabindex, '0');
        assert.ok(attrs(wrap)['aria-label'].length > 5);
        assert.match(html, /<table><caption>[^<]+<span class="unit">[^<]+<\/span><\/caption>/);
        assert.equal((html.match(/<th scope="col">/g) || []).length, chart.table.columns.length);
        assert.equal((html.match(/<th scope="row">/g) || []).length, chart.table.rows.length);

        /* keyboard stops: one tab stop, every point named */
        const groups = pointGroups(svg);
        const stops = chart.nav.kind === 'grid' ? chart.nav.series * chart.nav.points : chart.nav.count;
        assert.equal(groups.length, stops, chart.id);
        assert.equal(groups.filter((g) => g.attrs.tabindex === '0').length, 1);
        assert.equal(groups.filter((g) => g.attrs.tabindex === '-1').length, stops - 1);
        assert.deepEqual(
          groups.map((g) => Number(g.attrs['data-index'])),
          [...Array(stops).keys()]
        );
        groups.forEach((g) => {
          assert.equal(g.attrs.role, 'img');
          assert.ok(g.attrs['aria-label'].length > 10, g.attrs['aria-label']);
          assert.equal(g.attrs['data-chart'], chart.id);
        });
        assert.equal(new Set(groups.map((g) => g.attrs['aria-label'])).size, stops, 'every point has its own name');
      });
    });

    test(`[${lang}/${digits} @${width}px] open table: button says hide, table is not hidden`, () => {
      const chart = spec.charts[0];
      const html = sections.chartSectionHtml(spec, chart, { width, tableOpen: true });
      assert.equal(attrs(/<button[^>]*data-action="toggle-table"[^>]*>/.exec(html)[0])['aria-expanded'], 'true');
      assert.ok(html.includes('>' + spec.ui.hideTable + '</button>'));
      assert.equal(/<div class="table-wrap"[^>]* hidden>/.test(html), false);
    });

    test(`[${lang}/${digits} @${width}px] drawing stays inside the frame, and value labels do not overlap`, () => {
      spec.charts.forEach((chart) => {
        const svg = render(chart, spec, width);
        const W = Number(attrs(/<svg[^>]*>/.exec(svg)[0])['data-width']);
        assert.ok(W >= 280);
        texts(svg).forEach((t) => {
          const b = box(t);
          assert.ok(b.left >= -1 && b.right <= W + 1, `${chart.id} text "${t.text}" spans ${b.left.toFixed(1)}..${b.right.toFixed(1)} of ${W}`);
        });
        ['x1', 'x2', 'x', 'cx'].forEach((name) => {
          [...svg.matchAll(new RegExp(' ' + name + '="(-?[\\d.]+)"', 'g'))].forEach((m) => {
            assert.ok(Number(m[1]) >= -1 && Number(m[1]) <= W + 1, `${chart.id} ${name}=${m[1]} outside 0..${W}`);
          });
        });
        const labels = texts(svg).filter((t) => t.cls.startsWith('vlabel')).map(box);
        for (let i = 0; i < labels.length; i += 1) {
          for (let j = i + 1; j < labels.length; j += 1) {
            const a = labels[i];
            const b = labels[j];
            const overlap = a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
            assert.equal(overlap, false, `${chart.id}: value labels ${i} and ${j} overlap at ${width}px`);
          }
        }
      });
    });

    test(`[${lang}/${digits} @${width}px] hit areas are at least 24 by 24 px, no inline colours, ids are unique`, () => {
      spec.charts.forEach((chart) => {
        const html = sections.chartSectionHtml(spec, chart, { width });
        selfClosing(html, 'circle')
          .filter((c) => c.class === 'hit')
          .forEach((c) => assert.ok(Number(c.r) * 2 >= 24, 'circle hit area'));
        selfClosing(html, 'rect')
          .filter((r) => r.class === 'hit')
          .forEach((r) => assert.ok(Number(r.height) >= 24, 'row hit area'));
        assert.equal(/style="/.test(html), false, 'no inline styles');
        assert.equal(/(fill|stroke)="#/.test(html), false);
        assert.equal(/rgb\(|hsl\(|#[0-9a-f]{6}\b/i.test(html), false, 'no colour written in markup');
        const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
        assert.equal(new Set(ids).size, ids.length, `${chart.id}: duplicate ids`);
      });
    });
  });

  test(`[${lang}/${digits}] digits in the drawing follow the digit style`, () => {
    spec.charts.forEach((chart) => {
      const svg = render(chart, spec, 520);
      const visible = texts(svg)
        .map((t) => t.text)
        .concat([...svg.matchAll(/aria-label="([^"]*)"/g)].map((m) => m[1]))
        .join(' ');
      if (digits === 'arab') assert.equal(/[0-9]/.test(visible), false, `${chart.id}: Western digit in Arabic-Indic mode`);
      else assert.equal(/[٠-٩]/.test(visible), false, `${chart.id}: Arabic-Indic digit in Western mode`);
    });
  });
});

/* ---- the direction of the time axis and the bars ---- */
test('line charts: time runs left to right in English and right to left in Arabic', () => {
  ['occupancy', 'stay'].forEach((id) => {
    const xOf = (lang, point) => {
      const spec = buildSpec(data, lang, 'latn');
      const svg = render(spec.charts.find((c) => c.id === id), spec, 520);
      const group = pointGroups(svg).find((g) => g.attrs['data-series'] === '0' && g.attrs['data-point'] === String(point));
      return Number(/<circle class="hit" cx="([^"]+)"/.exec(group.body)[1]);
    };
    for (let p = 1; p < rows.length; p += 1) {
      assert.ok(xOf('en', p) > xOf('en', p - 1), `${id} English: quarter ${p} is right of quarter ${p - 1}`);
      assert.ok(xOf('ar', p) < xOf('ar', p - 1), `${id} Arabic: quarter ${p} is left of quarter ${p - 1}`);
    }
    assert.ok(Math.abs(xOf('en', 0) + xOf('ar', 0) - 520) < 0.02, 'the Arabic chart is the exact mirror image');
  });
});

test('line charts: the value axis labels sit on the start side (left in English, right in Arabic)', () => {
  const side = (lang) => {
    const spec = buildSpec(data, lang, 'latn');
    const svg = render(spec.charts[0], spec, 520);
    const ticks = texts(svg).filter((t) => t.cls === 'tick');
    const yTicks = ticks.filter((t) => !t.cls.includes('cat'));
    const axis = yTicks.filter((t) => /^\D*(45|65)/.test(t.text.replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x0660)));
    return { x: axis[0].x, anchor: axis[0].anchor };
  };
  assert.ok(side('en').x < 100 && side('en').anchor === 'end');
  assert.ok(side('ar').x > 420 && side('ar').anchor === 'start');
});

test('bar charts: bars start at the left edge in English and the right edge in Arabic', () => {
  ['employees', 'share'].forEach((id) => {
    const bars = (lang) => {
      const spec = buildSpec(data, lang, 'latn');
      const svg = render(spec.charts.find((c) => c.id === id), spec, 520);
      const first = pointGroups(svg)[0].body;
      const s1 = attrs(/<rect class="bar s1"[^>]*>/.exec(first)[0]);
      const s2 = attrs(/<rect class="bar s2"[^>]*>/.exec(first)[0]);
      return { s1: { left: Number(s1.x), right: Number(s1.x) + Number(s1.width) }, s2: { left: Number(s2.x), right: Number(s2.x) + Number(s2.width) } };
    };
    const en = bars('en');
    const ar = bars('ar');
    assert.ok(Math.abs(en.s1.right - en.s2.left) < 0.02, `${id} English: segments touch`);
    assert.ok(en.s1.left < en.s2.left, `${id} English: Saudi segment is on the left`);
    assert.ok(Math.abs(ar.s2.right - ar.s1.left) < 0.02, `${id} Arabic: segments touch`);
    assert.ok(ar.s1.left > ar.s2.left, `${id} Arabic: Saudi segment is on the right`);
    assert.ok(en.s1.left < 260 && ar.s1.right > 260, `${id}: English bars start in the left half, Arabic bars in the right half`);
  });
});

test('change bars: increases point toward the end side, decreases toward the start side', () => {
  const geometry = (lang) => {
    const spec = buildSpec(data, lang, 'latn');
    const svg = render(spec.charts.find((c) => c.id === 'change'), spec, 520);
    const zero = attrs(/<line class="zero"[^>]*>/.exec(svg)[0]);
    const g = pointGroups(svg);
    const rect = (i, style) => attrs(new RegExp('<rect class="bar ' + style + '"[^>]*>').exec(g[i].body)[0]);
    const saudi = rect(1, 's1');
    const non = rect(2, 's2');
    return {
      zeroX: Number(zero.x1),
      saudi: { left: Number(saudi.x), right: Number(saudi.x) + Number(saudi.width) },
      non: { left: Number(non.x), right: Number(non.x) + Number(non.width) }
    };
  };
  const en = geometry('en');
  const ar = geometry('ar');
  assert.ok(Math.abs(en.saudi.right - en.zeroX) < 0.02, 'English: the Saudi decrease ends at the zero line, going left');
  assert.ok(Math.abs(en.non.left - en.zeroX) < 0.02, 'English: the non-Saudi increase starts at the zero line, going right');
  assert.ok(Math.abs(ar.saudi.left - ar.zeroX) < 0.02, 'Arabic: the Saudi decrease goes right');
  assert.ok(Math.abs(ar.non.right - ar.zeroX) < 0.02, 'Arabic: the non-Saudi increase goes left');
});

test('the description says which way time runs, in the right language', () => {
  const en = buildSpec(data, 'en', 'latn').charts[0].desc;
  const ar = buildSpec(data, 'ar', 'latn').charts[0].desc;
  assert.ok(en.includes('time runs from left to right'));
  assert.ok(ar.includes('يسير الزمن من اليمين إلى اليسار'));
});

test('a stacked bar total equals the sum of its two parts in the source and on the page', () => {
  rows.forEach((r, i) => {
    assert.equal(expected.employees.total[i], r.saudi_employees + r.non_saudi_employees);
  });
  const spec = buildSpec(data, 'en', 'latn');
  spec.charts.find((c) => c.id === 'employees').points.forEach((p) => {
    assert.equal(p.saudi.value + p.nonsaudi.value, p.total.value);
  });
});

test('line charts say that the axis does not start at zero; the stay chart starts at zero and says nothing', () => {
  const spec = buildSpec(data, 'en', 'latn');
  assert.equal(spec.charts[0].axisNote, 'The vertical axis starts at 45%, not at zero.');
  assert.equal(spec.charts[0].scale.min, 45);
  assert.equal(spec.charts[1].axisNote, null);
  assert.equal(spec.charts[1].scale.min, 0);
  assert.equal(spec.charts[2].scale.min, 0);
  assert.equal(spec.charts[3].scale.min, 0);
});

test('the page as a whole: unique ids, headings never skip a level, five charts', () => {
  MODES.forEach(([lang, digits]) => {
    const spec = buildSpec(data, lang, digits);
    const html = sections.mainHtml(spec, { width: 520 });
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${lang}/${digits}: duplicate ids`);
    const levels = [...html.matchAll(/<h([1-6])[ >]/g)].map((m) => Number(m[1]));
    assert.ok(levels.length > 8);
    let previous = 1;
    levels.forEach((level) => {
      assert.ok(level <= previous + 1, `${lang}/${digits}: heading level jumps from ${previous} to ${level}`);
      previous = level;
    });
    assert.equal((html.match(/class="card chart-card"/g) || []).length, 5);
    assert.equal((html.match(/<table/g) || []).length, 6, 'five chart tables and the keyboard table');
  });
});

test('Arabic page sections mark the English publication title so it keeps its direction', () => {
  const html = sections.sourceHtml(buildSpec(data, 'ar', 'latn'));
  assert.match(html, /<span lang="en" dir="ltr">Tourism Establishments Statistics/);
  assert.equal(/<span lang="en"/.test(sections.sourceHtml(buildSpec(data, 'en', 'latn'))), false);
});
