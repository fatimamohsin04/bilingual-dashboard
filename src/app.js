/* Page behaviour: draws the page from the spec, switches language, digits and
   theme, redraws the charts when their width changes, moves focus between data
   points with the arrow keys and keeps each chart's status line up to date.
   All text and markup come from the pure modules; this file only touches the DOM. */
(function () {
  'use strict';

  var BD = window.BD;
  var root = document.documentElement;
  var content = document.getElementById('content');
  var state = {
    lang: BD.initialPrefs.lang,
    digits: BD.initialPrefs.digits,
    theme: BD.initialPrefs.theme,
    openTables: {},
    active: {},
    spec: null,
    drawnWidth: {}
  };

  function t(key) {
    return BD.i18n.t(state.lang, key);
  }

  function chartById(id) {
    return state.spec.charts.filter(function (chart) {
      return chart.id === id;
    })[0];
  }

  function wrapFor(id) {
    return content.querySelector('.chart-wrap[data-chart="' + id + '"]');
  }

  function setPrefInputs() {
    ['lang', 'digits', 'theme'].forEach(function (name) {
      var input = document.querySelector('input[name="' + name + '"][value="' + state[name] + '"]');
      if (input) input.checked = true;
    });
  }

  function applyStatic() {
    var spec = state.spec;
    root.lang = state.lang;
    root.dir = spec.dir;
    if (state.theme === 'auto') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', state.theme);
    document.title = spec.page.title;
    document.getElementById('page-title').textContent = spec.page.h1;
    document.getElementById('page-lede').textContent = spec.page.lede;
    document.getElementById('skip-link').textContent = spec.page.skip;
    document.querySelectorAll('[data-i18n]').forEach(function (element) {
      element.textContent = t(element.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-name-key]').forEach(function (element) {
      element.setAttribute('aria-label', t(element.getAttribute('data-name-key')));
    });
    var noscript = document.getElementById('noscript-note');
    if (noscript) noscript.remove();
    document.getElementById('about').innerHTML = BD.sections.aboutHtml(spec);
  }

  function drawChart(id) {
    var chart = chartById(id);
    var wrap = wrapFor(id);
    if (!chart || !wrap) return;
    var hadFocus = wrap.contains(document.activeElement);
    var width = Math.floor(wrap.clientWidth);
    if (width < 1) return;
    state.drawnWidth[id] = width;
    wrap.innerHTML = BD.charts.renderSvg(chart, { width: width, dir: state.spec.dir, activeIndex: state.active[id] || 0 });
    if (hadFocus) {
      var point = wrap.querySelector('.pt[data-index="' + (state.active[id] || 0) + '"]');
      if (point) point.focus();
    }
  }

  var observer = typeof ResizeObserver === 'function'
    ? new ResizeObserver(function (entries) {
        entries.forEach(function (entry) {
          var id = entry.target.getAttribute('data-chart');
          var width = Math.floor(entry.contentRect.width);
          if (width > 0 && Math.abs(width - (state.drawnWidth[id] || 0)) > 1) drawChart(id);
        });
      })
    : null;

  function render() {
    state.spec = BD.spec.buildSpec(BD.data, state.lang, state.digits);
    applyStatic();
    if (observer) observer.disconnect();
    content.innerHTML = BD.sections.mainHtml(state.spec, { width: 560, openTables: state.openTables });
    state.spec.charts.forEach(function (chart) {
      drawChart(chart.id);
      if (observer) observer.observe(wrapFor(chart.id));
    });
  }

  function focusPoint(id, index) {
    var wrap = wrapFor(id);
    var point = wrap && wrap.querySelector('.pt[data-index="' + index + '"]');
    if (point) point.focus();
  }

  content.addEventListener('focusin', function (event) {
    var point = event.target.closest && event.target.closest('.pt');
    if (!point) return;
    var id = point.getAttribute('data-chart');
    var index = Number(point.getAttribute('data-index'));
    state.active[id] = index;
    point.parentNode.querySelectorAll('.pt').forEach(function (other) {
      other.setAttribute('tabindex', other === point ? '0' : '-1');
    });
    document.getElementById(id + '-status').textContent = point.getAttribute('aria-label');
  });

  content.addEventListener('keydown', function (event) {
    var point = event.target.closest && event.target.closest('.pt');
    if (!point || event.ctrlKey || event.altKey || event.metaKey) return;
    var id = point.getAttribute('data-chart');
    var chart = chartById(id);
    var index = Number(point.getAttribute('data-index'));
    var result = BD.keys.resolveKey(chart.nav, index, event.key, state.spec.dir);
    if (!result.handled) return;
    event.preventDefault();
    if (result.index !== index) focusPoint(id, result.index);
  });

  content.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('[data-action="toggle-table"]');
    if (!button) return;
    var section = button.closest('.chart-card');
    var id = section.getAttribute('data-chart');
    var wrapper = section.querySelector('.table-wrap');
    var open = wrapper.hidden;
    wrapper.hidden = !open;
    state.openTables[id] = open;
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    button.textContent = open ? state.spec.ui.hideTable : state.spec.ui.showTable;
  });

  document.querySelectorAll('.controls input[type="radio"]').forEach(function (input) {
    input.addEventListener('change', function () {
      if (!input.checked) return;
      state[input.name] = input.value;
      BD.prefs.writeStored(BD.storage, input.name, input.value);
      if (input.name === 'theme') {
        if (state.theme === 'auto') root.removeAttribute('data-theme');
        else root.setAttribute('data-theme', state.theme);
      } else {
        render();
      }
    });
  });

  setPrefInputs();
  render();
})();
