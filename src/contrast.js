/* WCAG 2 contrast ratio. Colours are opaque hex values (#rgb or #rrggbb).
   Relative luminance uses the sRGB transfer function from the WCAG 2.2
   definition; the ratio is (lighter + 0.05) / (darker + 0.05). */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.BD = root.BD || {};
    root.BD.contrast = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function parseHex(hex) {
    var match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex).trim());
    if (!match) throw new RangeError('Not a hex colour: ' + hex);
    var digits = match[1];
    if (digits.length === 3) {
      digits = digits.split('').map(function (d) { return d + d; }).join('');
    }
    return [0, 2, 4].map(function (i) {
      return parseInt(digits.slice(i, i + 2), 16);
    });
  }

  function channel(value) {
    var c = value / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function luminance(hex) {
    var rgb = parseHex(hex);
    return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
  }

  function ratio(a, b) {
    var la = luminance(a);
    var lb = luminance(b);
    var hi = Math.max(la, lb);
    var lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
  }

  /* Two decimals, cut and not rounded: 4.499 must never read as 4.50. */
  function display(value) {
    return (Math.floor(value * 100) / 100).toFixed(2);
  }

  var THRESHOLDS = { text: 4.5, graphic: 3 };

  return { parseHex: parseHex, luminance: luminance, ratio: ratio, display: display, THRESHOLDS: THRESHOLDS };
});
