/* The keyboard map. One table drives three things: the key handler on the
   charts, the keyboard help shown on the page, and the keyboard map in the
   accessibility record. Arrow keys follow what is on screen: in Arabic the
   time axis runs right to left, so ArrowLeft goes to the next quarter. */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.BD = root.BD || {};
    root.BD.keys = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var KEYMAP = [
    { id: 'tab', scope: 'page', keys: { ltr: ['Tab'], rtl: ['Tab'] } },
    { id: 'shift-tab', scope: 'page', keys: { ltr: ['Shift+Tab'], rtl: ['Shift+Tab'] } },
    { id: 'inline-next', scope: 'chart', keys: { ltr: ['ArrowRight'], rtl: ['ArrowLeft'] } },
    { id: 'inline-prev', scope: 'chart', keys: { ltr: ['ArrowLeft'], rtl: ['ArrowRight'] } },
    { id: 'block-next', scope: 'chart', keys: { ltr: ['ArrowDown'], rtl: ['ArrowDown'] } },
    { id: 'block-prev', scope: 'chart', keys: { ltr: ['ArrowUp'], rtl: ['ArrowUp'] } },
    { id: 'first', scope: 'chart', keys: { ltr: ['Home'], rtl: ['Home'] } },
    { id: 'last', scope: 'chart', keys: { ltr: ['End'], rtl: ['End'] } },
    { id: 'activate', scope: 'button', keys: { ltr: ['Enter', 'Space'], rtl: ['Enter', 'Space'] } },
    {
      id: 'radio',
      scope: 'options',
      keys: {
        ltr: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'],
        rtl: ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']
      }
    }
  ];

  /* { ArrowRight: 'inline-next', ... } for the chart keys in one direction. */
  function chartKeyTable(dir) {
    var table = {};
    KEYMAP.forEach(function (entry) {
      if (entry.scope !== 'chart') return;
      entry.keys[dir].forEach(function (key) {
        table[key] = entry.id;
      });
    });
    return table;
  }

  /* nav is { kind: 'grid', series, points } (index = series * points + point)
     or { kind: 'list', count }. Returns the index to focus next. Movement stops
     at the ends; it does not wrap. */
  function resolveKey(nav, index, key, dir) {
    var action = chartKeyTable(dir === 'rtl' ? 'rtl' : 'ltr')[key];
    if (!action) return { handled: false, index: index };
    if (nav.kind === 'grid') {
      var series = Math.floor(index / nav.points);
      var point = index % nav.points;
      if (action === 'inline-next') point = Math.min(point + 1, nav.points - 1);
      else if (action === 'inline-prev') point = Math.max(point - 1, 0);
      else if (action === 'block-next') series = Math.min(series + 1, nav.series - 1);
      else if (action === 'block-prev') series = Math.max(series - 1, 0);
      else if (action === 'first') point = 0;
      else if (action === 'last') point = nav.points - 1;
      return { handled: true, index: series * nav.points + point };
    }
    var next = index;
    if (action === 'inline-next' || action === 'block-next') next = Math.min(index + 1, nav.count - 1);
    else if (action === 'inline-prev' || action === 'block-prev') next = Math.max(index - 1, 0);
    else if (action === 'first') next = 0;
    else if (action === 'last') next = nav.count - 1;
    return { handled: true, index: next };
  }

  return { KEYMAP: KEYMAP, chartKeyTable: chartKeyTable, resolveKey: resolveKey };
});
