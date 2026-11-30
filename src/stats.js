/* Small statistics helpers. Plain functions, no dependencies.
   Used in the browser (as BD.stats) and in the Node tests (require). */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.BD = root.BD || {};
    root.BD.stats = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function isNumber(x) {
    return typeof x === 'number' && Number.isFinite(x);
  }

  function need(x, name) {
    if (!isNumber(x)) {
      throw new TypeError(name + ' must be a finite number, got ' + String(x));
    }
  }

  /* Number of digits after the decimal point in the shortest text form of x.
     60.9 -> 1, 63 -> 0, 1e-7 -> 7. */
  function decimalPlaces(x) {
    need(x, 'value');
    var text = String(x);
    var exp = /^-?(\d+)(?:\.(\d+))?e([+-]\d+)$/i.exec(text);
    if (exp) {
      var fraction = exp[2] ? exp[2].length : 0;
      return Math.max(0, fraction - Number(exp[3]));
    }
    var dot = text.indexOf('.');
    return dot < 0 ? 0 : text.length - dot - 1;
  }

  /* Round to a fixed number of digits and avoid a negative zero. */
  function roundTo(x, digits) {
    need(x, 'value');
    var result = Number(x.toFixed(digits));
    return result === 0 ? 0 : result;
  }

  /* to - from, rounded to the number of decimals that the inputs have.
     The difference of two decimals carries binary noise (63.0 - 60.9 is
     2.1000000000000014); rounding to the inputs' own decimals removes it. */
  function difference(from, to, digits) {
    need(from, 'from');
    need(to, 'to');
    var places = digits === undefined ? Math.max(decimalPlaces(from), decimalPlaces(to)) : digits;
    return roundTo(to - from, places);
  }

  /* Change between two percentages, in percentage points. */
  function percentagePointChange(from, to, digits) {
    return difference(from, to, digits);
  }

  /* Relative change of a count or amount, in percent: (to - from) / from * 100.
     The starting value must be positive; a change from zero has no percentage. */
  function percentChange(from, to) {
    need(from, 'from');
    need(to, 'to');
    if (from <= 0) {
      throw new RangeError('percent change needs a positive starting value, got ' + from);
    }
    return ((to - from) / from) * 100;
  }

  /* part as a percentage of total. */
  function shareOf(part, total) {
    need(part, 'part');
    need(total, 'total');
    if (total <= 0) {
      throw new RangeError('total must be positive, got ' + total);
    }
    if (part < 0 || part > total) {
      throw new RangeError('part must lie between 0 and the total, got ' + part + ' of ' + total);
    }
    return (part / total) * 100;
  }

  function direction(delta) {
    need(delta, 'delta');
    return delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  }

  /* Index of the smallest and the largest value (first one wins a tie). */
  function extremes(values) {
    if (!Array.isArray(values) || values.length === 0) {
      throw new RangeError('extremes needs at least one value');
    }
    var minIndex = 0;
    var maxIndex = 0;
    values.forEach(function (value, i) {
      need(value, 'value ' + i);
      if (value < values[minIndex]) minIndex = i;
      if (value > values[maxIndex]) maxIndex = i;
    });
    return { minIndex: minIndex, maxIndex: maxIndex };
  }

  /* 'rising' or 'falling' when every step goes the same way, else 'mixed'. */
  function trendShape(values) {
    if (values.length < 2) return 'mixed';
    var up = true;
    var down = true;
    for (var i = 1; i < values.length; i += 1) {
      if (!(values[i] > values[i - 1])) up = false;
      if (!(values[i] < values[i - 1])) down = false;
    }
    return up ? 'rising' : down ? 'falling' : 'mixed';
  }

  /* Axis ticks that are multiples of 1, 2 or 5 times a power of ten.
     Picks the smallest step that needs no more than maxIntervals intervals
     between the rounded-out minimum and maximum. */
  function niceTicks(lo, hi, maxIntervals) {
    need(lo, 'lo');
    need(hi, 'hi');
    if (hi < lo) throw new RangeError('hi must not be below lo');
    if (!(maxIntervals >= 1)) throw new RangeError('maxIntervals must be at least 1');
    if (hi === lo) hi = lo + 1;
    var span = hi - lo;
    var base = Math.pow(10, Math.floor(Math.log10(span)) - 1);
    var step = null;
    var min = null;
    var max = null;
    for (var k = 0; k < 4 && step === null; k += 1) {
      var scale = base * Math.pow(10, k);
      var multiples = [1, 2, 5];
      for (var m = 0; m < multiples.length; m += 1) {
        var candidate = scale * multiples[m];
        var first = Math.floor(lo / candidate + 1e-9);
        var last = Math.ceil(hi / candidate - 1e-9);
        if (last - first <= maxIntervals) {
          step = candidate;
          min = first * candidate;
          max = last * candidate;
          break;
        }
      }
    }
    var count = Math.round((max - min) / step);
    var ticks = [];
    for (var i = 0; i <= count; i += 1) {
      ticks.push(Number((min + i * step).toFixed(10)));
    }
    return { min: Number(min.toFixed(10)), max: Number(max.toFixed(10)), step: step, ticks: ticks };
  }

  return {
    decimalPlaces: decimalPlaces,
    roundTo: roundTo,
    difference: difference,
    percentagePointChange: percentagePointChange,
    percentChange: percentChange,
    shareOf: shareOf,
    direction: direction,
    extremes: extremes,
    trendShape: trendShape,
    niceTicks: niceTicks
  };
});
