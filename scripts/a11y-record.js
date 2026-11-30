/* Writes the accessibility record from measurements, not from memory:
     reports/a11y-contrast.json   every colour pair in the light, dark and print themes
     reports/accessibility.md     the readable record
   Inputs: src/styles.css (colour tokens), src/a11y-pairs.js (the pairs),
   src/keys.js and src/i18n.js (the keyboard map), reports/history/contrast-before.json
   (the first measurement, kept so the fixes can be shown) and
   reports/browser-check.json (written by scripts/browser-check.js).
   Run: node scripts/a11y-record.js
   There are no dates in the output, so the same inputs give the same bytes. */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { snapshot, summary } = require('./contrast-snapshot.js');
const { KEYMAP } = require('../src/keys.js');
const { strings } = require('../src/i18n.js');

const ROOT = path.resolve(__dirname, '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
const exists = (...p) => fs.existsSync(path.join(ROOT, ...p));

function cell(text) {
  return String(text).replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

function table(head, rows) {
  const lines = ['| ' + head.map(cell).join(' | ') + ' |', '| ' + head.map(() => '---').join(' | ') + ' |'];
  rows.forEach((r) => lines.push('| ' + r.map(cell).join(' | ') + ' |'));
  return lines.join('\n');
}

function themeTable(results) {
  return table(
    ['Pair', 'Used for', 'Colours (front on back)', 'Ratio', 'Needed', 'Result'],
    results.map((r) => [
      r.fg + ' on ' + r.bg,
      r.use,
      r.fgColour + ' on ' + r.bgColour,
      r.shown + ' : 1',
      r.needed === null ? 'not gated' : r.needed + ' : 1',
      r.pass === null ? 'decoration' : r.pass ? 'pass' : 'FAIL'
    ])
  );
}

function main() {
  const now = snapshot();
  const sum = summary(now);
  const before = JSON.parse(read('reports', 'history', 'contrast-before.json'));
  const beforeSum = summary(before);
  const browser = exists('reports', 'browser-check.json') ? JSON.parse(read('reports', 'browser-check.json')) : null;

  fs.writeFileSync(
    path.join(ROOT, 'reports', 'a11y-contrast.json'),
    JSON.stringify({ tokens: now.tokens, summary: sum, themes: now.themes, firstMeasurement: { summary: beforeSum } }, null, 2) + '\n',
    'utf8'
  );

  const out = [];
  out.push('# Accessibility record');
  out.push('');
  out.push(
    'This file is written by `node scripts/a11y-record.js` from the CSS colour tokens, the pair list, the keyboard map and the output of `scripts/browser-check.js`. Do not edit it by hand: run the scripts again. Nothing in it was typed from memory.'
  );
  out.push('');
  out.push('## What was and was not checked');
  out.push('');
  out.push('Checked by script: colour contrast of every pair of colours in the light, dark and print themes; the keyboard map; tab order and visible focus; accessible names and descriptions as the browser computes them; target sizes; sideways overflow at nine widths; the colours the page really paints; theme, print and reduced-motion behaviour.');
  out.push('');
  out.push('Not done:');
  out.push('');
  out.push('- No screen reader was used. The names and descriptions below come from the browser\'s accessibility tree, which is not the same as hearing them read out.');
  out.push('- No person used the dashboard. There are no user-testing results.');
  out.push('- An automated checker (axe-core, pa11y) was not run: none is installed on this computer and I did not install one.');
  out.push('- Forced-colors mode and browsers other than Microsoft Edge were not tested.');
  out.push('- The Arabic text has not been read by a fluent Arabic reader.');
  out.push('- This is not a claim of WCAG conformance. It lists what was measured.');
  out.push('');

  /* ---------------- contrast ---------------- */
  out.push('## Colour contrast');
  out.push('');
  out.push('Method: the WCAG 2 relative-luminance formula, written in `src/contrast.js` and checked against ratios computed separately in Python (`tests/known_answers.py`). Text pairs need 4.5 : 1 (WCAG 1.4.3). Graphic pairs need 3 : 1 (1.4.11): chart lines, markers, bar outlines, borders of controls and focus indicators. Decoration pairs (gridlines, card borders) are measured but not gated, because the values are written on every mark and the borders carry no information. Ratios are cut to two decimals, not rounded, so 4.499 is never shown as 4.50.');
  out.push('');
  out.push('The page has one set of colour tokens per theme. The dark theme is used when the system asks for it and the page is on Auto, or when Dark is chosen. Print always uses the light tokens, so the print block is measured too.');
  out.push('');
  out.push('Pairs measured: ' + now.themes.light.length + ' per theme (' + now.themes.light.filter((p) => p.kind === 'text').length + ' text, ' + now.themes.light.filter((p) => p.kind === 'graphic').length + ' graphic, ' + now.themes.light.filter((p) => p.kind === 'decor').length + ' decoration).');
  out.push('');
  out.push(table(['Theme', 'Gated pairs', 'Passed', 'Failed'], ['light', 'dark', 'print'].map((t) => [t, sum[t].checked, sum[t].passed, sum[t].failed.length ? sum[t].failed.join('; ') : 'none'])));
  out.push('');
  out.push('### Failures found and fixed');
  out.push('');
  out.push('First measurement, with the colours I chose before looking at any ratio (`reports/history/contrast-before.json`):');
  out.push('');
  out.push(table(['Theme', 'Gated pairs', 'Passed', 'Failed'], ['light', 'dark', 'print'].map((t) => [t, beforeSum[t].checked, beforeSum[t].passed, beforeSum[t].failed.length + ' (' + beforeSum[t].failed.join('; ') + ')'])));
  out.push('');
  out.push('Colour tokens changed to fix them (before, then after):');
  out.push('');
  const changes = [];
  ['light', 'dark'].forEach((theme) => {
    Object.keys(now.tokens[theme]).forEach((token) => {
      if (before.tokens[theme][token] !== now.tokens[theme][token]) changes.push([theme, token, before.tokens[theme][token], now.tokens[theme][token]]);
    });
  });
  out.push(changes.length ? table(['Theme', 'Token', 'Before', 'After'], changes) : 'No token changed since the first measurement.');
  out.push('');
  out.push('Before and after for each pair that failed in any theme:');
  out.push('');
  const failedIds = new Set();
  ['light', 'dark', 'print'].forEach((theme) => before.themes[theme].filter((p) => p.pass === false).forEach((p) => failedIds.add(p.id)));
  const beforeAfter = [];
  [...failedIds].forEach((id) => {
    ['light', 'dark'].forEach((theme) => {
      const b = before.themes[theme].find((p) => p.id === id);
      const a = now.themes[theme].find((p) => p.id === id);
      if (b.pass === false) beforeAfter.push([id, theme, b.shown + ' : 1 (needs ' + b.needed + ')', a.shown + ' : 1', a.pass ? 'pass' : 'FAIL']);
    });
  });
  out.push(beforeAfter.length ? table(['Pair', 'Theme', 'Before', 'After', 'Result'], beforeAfter) : 'Nothing failed in the first measurement.');
  out.push('');
  out.push('The print theme repeats the light tokens, so its failures and fixes are the light ones.');
  out.push('');
  ['light', 'dark', 'print'].forEach((theme) => {
    out.push('### Every pair, ' + theme + ' theme');
    out.push('');
    out.push(themeTable(now.themes[theme]));
    out.push('');
  });

  /* ---------------- keyboard ---------------- */
  out.push('## Keyboard map');
  out.push('');
  out.push('One table in `src/keys.js` drives the key handler, the keyboard card on the page and this list. Arrow keys follow what is on screen: in Arabic the time axis runs right to left, so ArrowLeft goes to the next quarter.');
  out.push('');
  out.push(table(['Where', 'Left to right', 'Right to left', 'What it does'], KEYMAP.map((e) => [e.scope, e.keys.ltr.join(' or '), e.keys.rtl.join(' or '), strings.en['kb.' + e.id]])));
  out.push('');

  if (browser) {
    out.push('Each documented key was pressed as a real key event in ' + browser.browser + ' and the result read back. English:');
    out.push('');
    out.push(table(['Step', 'Result'], browser.keyboardTests.english.map((r) => [r.step, r.pass ? 'pass' : 'FAIL'])));
    out.push('');
    out.push('Arabic:');
    out.push('');
    out.push(table(['Step', 'Result'], browser.keyboardTests.arabic.map((r) => [r.step, r.pass ? 'pass' : 'FAIL'])));
    out.push('');
    out.push('### Tab order and focus indicator (English page, wide)');
    out.push('');
    out.push('Every stop was reached with the Tab key, in the order of the page, and the focus indicator was measured on each.');
    out.push('');
    out.push(table(['#', 'Stop', 'Visible indicator', 'Measured'], browser.tabOrder.map((r, i) => [i + 1, r.stop, r.indicator ? 'yes' : 'NO', r.how])));
    out.push('');
    out.push('### Accessible names (from the browser\'s accessibility tree, English page)');
    out.push('');
    out.push('Buttons, options, links, chart groups, regions and headings. Chart groups carry a description (the length is given). The chart points are images with their own names; they are counted in the checks below, not listed here.');
    out.push('');
    out.push(table(['Role', 'Name', 'Description'], browser.accessibleNames.map((n) => [n.role, n.name, n.describedBy])));
    out.push('');
    out.push('### Target sizes');
    out.push('');
    out.push('Smallest width and height, in CSS px, of each kind of control. WCAG 2.2 asks for 24 by 24 at least (2.5.8); this project aims for 44 by 44 on controls and chart points.');
    out.push('');
    const sizeRows = [];
    Object.keys(browser.targetSizes).forEach((width) => {
      Object.entries(browser.targetSizes[width]).forEach(([kind, v]) => sizeRows.push([width + ' px wide', kind, v.count, v.minWidth, v.minHeight]));
    });
    out.push(table(['Viewport', 'Kind', 'Count', 'Smallest width', 'Smallest height'], sizeRows));
    out.push('');
    out.push('### Page width');
    out.push('');
    out.push(table(['Language', 'Viewport', 'Document width', 'Window width', 'Result'], browser.overflow.map((o) => [o.lang, o.width + ' px', o.scrollWidth, o.clientWidth, o.scrollWidth <= o.clientWidth && o.offenders.length === 0 ? 'no sideways scroll' : 'OVERFLOW'])));
    out.push('');
    out.push('### Everything the browser run checked');
    out.push('');
    out.push(table(['Check', 'What it tests', 'Result'], browser.checks.map((c) => [c.id, c.description, c.pass ? 'pass' : 'FAIL'])));
    out.push('');
    out.push('Browser: ' + browser.browser + ', headless, empty profile. ' + browser.requests.total + ' requests were made during the run; ' + browser.requests.notLocal + ' went anywhere other than a local file. The colours the page painted that are not one of the 16 tokens: light ' + browser.colours.light.unexpected.length + ', dark ' + browser.colours.dark.unexpected.length + '.');
    out.push('');
    out.push('Headless Edge has one quirk that I met while writing the check: after a Tab press leaves the document, arrow, Home and End events sent through the debugging connection stop reaching the page for the rest of that session. I did not find the cause. The listener on the document never saw those events, so it does not look like a fault in the page code. The check therefore does the Tab walk, runs the arrow-key tests in a fresh state and tests "Tab leaves the page" last.');
    out.push('');
  } else {
    out.push('`reports/browser-check.json` is not present, so the browser measurements are missing from this record. Run `node scripts/browser-check.js` and then this script again.');
    out.push('');
  }

  out.push('## Things the design does for accessibility');
  out.push('');
  out.push('- Every chart has a title and a description inside the SVG, a text summary written from the numbers, a table of all its values behind a "Show as table" button, and a status line (`aria-live="polite"`) that repeats the value of the focused point.');
  out.push('- Each chart is one tab stop. Inside it the arrow keys, Home and End move between points (roving tabindex). Movement stops at the ends and does not wrap.');
  out.push('- Colour is never the only carrier. The two series differ by line dash and marker shape in the line charts and by solid fill versus diagonal hatch in the bar charts; the total is dotted. Every mark has its value written next to it, or inside a label plate that keeps the text contrast, where the segment is wide enough.');
  out.push('- Where a bar segment is too narrow for its number (phone widths), the number is left off the drawing and is still in the table, the status line and the point\'s name. This is a choice: it trades some numbers on screen for labels that do not collide.');
  out.push('- The focus ring of a chart point is drawn in the SVG, so it does not depend on browser outline support for SVG elements.');
  out.push('- Direction: `dir` and `lang` change on the root element, CSS uses logical properties only (a test fails on `left`/`right` properties), and the chart code works in logical x and mirrors at the end.');
  out.push('- Reduced motion: transitions are cut to 0.001 s when the system asks for it. There is no animation beyond short colour and border transitions.');
  out.push('');
  fs.writeFileSync(path.join(ROOT, 'reports', 'accessibility.md'), out.join('\n') + '\n', 'utf8');
  console.log('wrote reports/a11y-contrast.json and reports/accessibility.md');
  console.log(JSON.stringify(sum));
}

main();
