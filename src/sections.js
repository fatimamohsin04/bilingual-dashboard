/* HTML text for each part of the page. Pure functions: spec in, markup out.
   Every value that came from the data or from the text tables is escaped. */
(function (root, factory) {
  'use strict';
  var deps = typeof module === 'object' && module.exports
    ? { charts: require('./charts.js') }
    : { charts: root.BD.charts };
  var api = factory(deps);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.BD = root.BD || {};
    root.BD.sections = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (deps) {
  'use strict';

  var esc = deps.charts.esc;

  function keyFiguresHtml(spec) {
    var items = spec.keyFigures
      .map(function (kf) {
        return (
          '<li class="kf kf-' + kf.direction + '" data-kf="' + kf.id + '">' +
          '<h3 class="kf-label">' + esc(kf.label) + '</h3>' +
          '<p class="kf-main"><span class="arrow" aria-hidden="true">' + kf.arrow + '</span> ' +
          '<span class="dirword">' + esc(kf.directionWord) + '</span> ' +
          '<strong class="kf-value" data-value="' + kf.delta + '">' + esc(kf.headline) + '</strong></p>' +
          '<p class="kf-detail">' + esc(kf.detail) + '</p>' +
          (kf.extra ? '<p class="kf-detail">' + esc(kf.extra) + '</p>' : '') +
          '</li>'
        );
      })
      .join('');
    return (
      '<h2 id="kf-title">' + esc(spec.keyFiguresTitle) + '</h2>' +
      '<p class="note">' + esc(spec.keyFiguresNote) + '</p>' +
      '<ul class="kf-grid">' + items + '</ul>'
    );
  }

  function legendHtml(spec, chart) {
    if (!chart.legend.length) return '';
    return (
      '<ul class="legend" aria-label="' + esc(spec.ui.legend) + '">' +
      chart.legend
        .map(function (item) {
          return '<li>' + deps.charts.legendSwatch(chart, item) + '<span>' + esc(item.name) + '</span></li>';
        })
        .join('') +
      '</ul>'
    );
  }

  function tableHtml(chart) {
    var t = chart.table;
    var head = t.columns
      .map(function (text) {
        return '<th scope="col">' + esc(text) + '</th>';
      })
      .join('');
    var body = t.rows
      .map(function (row) {
        return (
          '<tr><th scope="row">' + esc(row.header) + '</th>' +
          row.cells
            .map(function (cell) {
              return '<td data-value="' + cell.value + '">' + esc(cell.text) + '</td>';
            })
            .join('') +
          '</tr>'
        );
      })
      .join('');
    return (
      '<table><caption>' + esc(t.caption) + ' <span class="unit">' + esc(t.unit) + '</span></caption>' +
      '<thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table>'
    );
  }

  /* One chart: heading, question, summary, legend, drawing, live status line,
     the table toggle and the table. */
  function chartSectionHtml(spec, chart, options) {
    var opts = options || {};
    var width = opts.width || 560;
    var tableOpen = !!opts.tableOpen;
    var svg = deps.charts.renderSvg(chart, { width: width, dir: spec.dir, activeIndex: opts.activeIndex || 0 });
    var id = chart.id;
    return (
      '<section class="card chart-card" id="chart-' + id + '" data-chart="' + id + '" aria-labelledby="' + id + '-heading">' +
      '<h2 id="' + id + '-heading">' + esc(chart.title) + '</h2>' +
      '<p class="question">' + esc(chart.question) + '</p>' +
      '<p class="summary" id="' + id + '-summary">' + esc(chart.summary) + '</p>' +
      legendHtml(spec, chart) +
      '<p class="help" id="' + id + '-help">' + esc(chart.help) + '</p>' +
      '<div class="chart-wrap" data-chart="' + id + '">' + svg + '</div>' +
      (chart.axisNote ? '<p class="axis-note">' + esc(chart.axisNote) + '</p>' : '') +
      '<p class="status" id="' + id + '-status" aria-live="polite" aria-atomic="true">' + esc(spec.ui.statusIdle) + '</p>' +
      '<div class="chart-actions"><button type="button" class="btn" data-action="toggle-table" aria-expanded="' + (tableOpen ? 'true' : 'false') +
      '" aria-controls="' + id + '-table-wrap">' + esc(tableOpen ? spec.ui.hideTable : spec.ui.showTable) + '</button></div>' +
      '<div class="table-wrap" id="' + id + '-table-wrap" role="region" tabindex="0" aria-label="' + esc(chart.table.region) + '"' + (tableOpen ? '' : ' hidden') + '>' +
      tableHtml(chart) +
      '</div>' +
      '</section>'
    );
  }

  function sourceHtml(spec) {
    var s = spec.source;
    var foreign = spec.lang === 'ar' ? ' lang="en" dir="ltr"' : '';
    return (
      '<h2 id="source-title">' + esc(s.title) + '</h2>' +
      '<dl class="meta">' +
      '<dt>' + esc(spec.sourceLabels.publisher) + '</dt><dd>' + esc(s.publisher) + '</dd>' +
      '<dt>' + esc(spec.sourceLabels.publication) + '</dt><dd><span' + foreign + '>' + esc(s.publication) + '</span></dd>' +
      '<dt>' + esc(spec.sourceLabels.retrieved) + '</dt><dd>' + esc(s.retrieved) + '</dd>' +
      '<dt>' + esc(spec.sourceLabels.scope) + '</dt><dd>' + esc(s.scope) + '</dd>' +
      '<dt>' + esc(spec.sourceLabels.method) + '</dt><dd>' + esc(s.method) + '</dd>' +
      '<dt>' + esc(spec.sourceLabels.check) + '</dt><dd>' + esc(s.check) + '</dd>' +
      '<dt>' + esc(spec.sourceLabels.reuse) + '</dt><dd>' + esc(s.reuse) + '</dd>' +
      '<dt>' + esc(spec.sourceLabels.figures) + '</dt><dd><ul class="plain">' +
      s.figures
        .map(function (f) {
          return '<li>' + esc(f.measure) + ': ' + esc(f.text) + '</li>';
        })
        .join('') +
      '</ul><p>' + esc(s.measuresNote) + '</p></dd>' +
      '</dl>' +
      '<p class="src-link"><a href="' + esc(s.url) + '" rel="noopener noreferrer">' + esc(spec.sourceLabels.link) + '</a></p>' +
      '<h3>' + esc(spec.sourceLabels.limits) + '</h3>' +
      '<ul class="limits">' +
      s.limits
        .map(function (limit) {
          return '<li>' + esc(limit) + '</li>';
        })
        .join('') +
      '</ul>'
    );
  }

  function keyboardHtml(spec) {
    var rows = spec.keyboard
      .map(function (entry) {
        var keys = entry.keys
          .map(function (key) {
            return '<kbd dir="ltr">' + esc(key) + '</kbd>';
          })
          .join(' ' + esc(spec.keyboardHead.or) + ' ');
        return '<tr><th scope="row">' + keys + '</th><td>' + esc(entry.text) + '</td></tr>';
      })
      .join('');
    return (
      '<h2 id="keyboard-title">' + esc(spec.keyboardTitle) + '</h2>' +
      '<p>' + esc(spec.keyboardIntro) + '</p>' +
      '<div class="table-wrap" role="region" tabindex="0" aria-label="' + esc(spec.keyboardTitle) + '">' +
      '<table class="kb-table"><thead><tr><th scope="col">' + esc(spec.keyboardHead.key) + '</th><th scope="col">' +
      esc(spec.keyboardHead.does) + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
    );
  }

  function aboutHtml(spec) {
    return '<h2 id="about-title">' + esc(spec.about.title) + '</h2><p>' + esc(spec.about.text) + '</p>';
  }

  /* The whole main content, used by the tests and by the page. The about text
     lives in the page footer and is drawn by aboutHtml. */
  function mainHtml(spec, options) {
    var opts = options || {};
    var widths = opts.widths || {};
    return (
      '<section class="card" id="key-figures" aria-labelledby="kf-title">' + keyFiguresHtml(spec) + '</section>' +
      spec.charts
        .map(function (chart) {
          return chartSectionHtml(spec, chart, { width: widths[chart.id] || opts.width || 560, tableOpen: !!(opts.openTables && opts.openTables[chart.id]) });
        })
        .join('') +
      '<section class="card" id="source" aria-labelledby="source-title">' + sourceHtml(spec) + '</section>' +
      '<section class="card" id="keyboard" aria-labelledby="keyboard-title">' + keyboardHtml(spec) + '</section>'
    );
  }

  return {
    keyFiguresHtml: keyFiguresHtml,
    chartSectionHtml: chartSectionHtml,
    tableHtml: tableHtml,
    sourceHtml: sourceHtml,
    keyboardHtml: keyboardHtml,
    aboutHtml: aboutHtml,
    mainHtml: mainHtml
  };
});
