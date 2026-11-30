/* Every pair of colours that meets another colour in the interface, with the
   kind of check it needs. 'text' needs 4.5:1, 'graphic' needs 3:1 (WCAG 1.4.3
   and 1.4.11). 'decor' pairs are separators that carry no information; they
   are measured and reported but they do not fail the build.
   tests/contrast.test.js checks that this list covers every colour token. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.BD = root.BD || {};
    root.BD.a11yPairs = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var PAIRS = [
    { id: 'ink-on-bg', fg: '--ink', bg: '--bg', kind: 'text', use: 'Body text on the page background' },
    { id: 'ink-on-surface', fg: '--ink', bg: '--surface', kind: 'text', use: 'Headings, body text, chart labels and label plates on cards and the header' },
    { id: 'ink-on-surface-2', fg: '--ink', bg: '--surface-2', kind: 'text', use: 'Table header cells, the status line, key caps and a hovered chart row' },
    { id: 'muted-on-bg', fg: '--muted', bg: '--bg', kind: 'text', use: 'Notes on the page background' },
    { id: 'muted-on-surface', fg: '--muted', bg: '--surface', kind: 'text', use: 'Secondary text, axis tick labels, units and the lede' },
    { id: 'muted-on-surface-2', fg: '--muted', bg: '--surface-2', kind: 'text', use: 'Axis labels inside a hovered chart row' },
    { id: 'link-on-surface', fg: '--link', bg: '--surface', kind: 'text', use: 'Links' },
    { id: 'on-accent-on-accent', fg: '--on-accent', bg: '--accent', kind: 'text', use: 'Text of the selected option in a setting' },
    { id: 's1-on-surface', fg: '--s1', bg: '--surface', kind: 'graphic', use: 'First series: line, marker, bar and its outline' },
    { id: 's2-on-surface', fg: '--s2', bg: '--surface', kind: 'graphic', use: 'Second series: dashed line, marker, hatched bar stripes and outline' },
    { id: 's3-on-surface', fg: '--s3', bg: '--surface', kind: 'graphic', use: 'Total series: dotted bar and outline' },
    { id: 'axis-on-surface', fg: '--axis', bg: '--surface', kind: 'graphic', use: 'Baseline and zero line of a chart' },
    { id: 'border-on-surface', fg: '--border', bg: '--surface', kind: 'graphic', use: 'Borders of options, buttons, key caps and scrollable tables' },
    { id: 'focus-on-surface', fg: '--focus', bg: '--surface', kind: 'graphic', use: 'Focus indicator on cards and the header' },
    { id: 'focus-on-bg', fg: '--focus', bg: '--bg', kind: 'graphic', use: 'Focus indicator on the page background' },
    { id: 'focus-on-surface-2', fg: '--focus', bg: '--surface-2', kind: 'graphic', use: 'Focus ring on a hovered chart row' },
    { id: 'accent-on-surface', fg: '--accent', bg: '--surface', kind: 'graphic', use: 'Selected option fill against the header' },
    { id: 'accent-on-surface-2', fg: '--accent', bg: '--surface-2', kind: 'graphic', use: 'Edge of the status line' },
    { id: 'grid-on-surface', fg: '--grid', bg: '--surface', kind: 'decor', use: 'Gridlines (values are also written on every mark)' },
    { id: 'rule-on-surface', fg: '--rule', bg: '--surface', kind: 'decor', use: 'Card borders and row separators' },
    { id: 'rule-on-bg', fg: '--rule', bg: '--bg', kind: 'decor', use: 'Card borders against the page background' }
  ];

  return { PAIRS: PAIRS };
});
