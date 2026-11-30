/* Number, date and quarter formatting. Everything goes through Intl.
   A formatter is made for one language ('en' or 'ar') and one digit style
   ('latn' for 0-9, 'arab' for the Arabic-Indic digits). */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.BD = root.BD || {};
    root.BD.format = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var LANGUAGES = ['en', 'ar'];
  var DIGIT_STYLES = ['latn', 'arab'];
  var AR_ORDINALS = { 1: 'الأول', 2: 'الثاني', 3: 'الثالث', 4: 'الرابع' };
  var cache = Object.create(null);

  function baseLocale(lang) {
    return lang === 'ar' ? 'ar-SA' : 'en-GB';
  }

  function makeFormatter(lang, digits) {
    if (LANGUAGES.indexOf(lang) < 0) throw new RangeError('Unknown language: ' + lang);
    if (DIGIT_STYLES.indexOf(digits) < 0) throw new RangeError('Unknown digit style: ' + digits);
    var key = lang + '/' + digits;
    if (cache[key]) return cache[key];

    var locale = baseLocale(lang) + '-u-nu-' + digits;
    var dateLocale = baseLocale(lang) + '-u-ca-gregory-nu-' + digits;
    var numberFormats = Object.create(null);

    function numberFormat(options) {
      var id = JSON.stringify(options);
      if (!numberFormats[id]) numberFormats[id] = new Intl.NumberFormat(locale, options);
      return numberFormats[id];
    }

    function fixed(d, extra) {
      var options = { minimumFractionDigits: d, maximumFractionDigits: d };
      for (var name in extra) options[name] = extra[name];
      return options;
    }

    function needNumber(n) {
      if (typeof n !== 'number' || !Number.isFinite(n)) throw new TypeError('Not a finite number: ' + String(n));
      return n;
    }

    var formatter = {
      lang: lang,
      digits: digits,
      dir: lang === 'ar' ? 'rtl' : 'ltr',
      locale: locale,
      dateLocale: dateLocale,

      /* 247713 -> "247,713" */
      integer: function (n) {
        return numberFormat({ maximumFractionDigits: 0 }).format(needNumber(n));
      },
      /* 60.9 with d = 1 -> "60.9" */
      decimal: function (n, d) {
        return numberFormat(fixed(d, {})).format(needNumber(n));
      },
      /* A value that is already in percent: 60.9 -> "60.9%" */
      percent: function (n, d) {
        return numberFormat(fixed(d, { style: 'percent' })).format(needNumber(n) / 100);
      },
      /* +2.1 and -1.8, no sign for zero */
      signedDecimal: function (n, d) {
        return numberFormat(fixed(d, { signDisplay: 'exceptZero' })).format(needNumber(n));
      },
      signedPercent: function (n, d) {
        return numberFormat(fixed(d, { style: 'percent', signDisplay: 'exceptZero' })).format(needNumber(n) / 100);
      },
      signedInteger: function (n) {
        return numberFormat({ maximumFractionDigits: 0, signDisplay: 'exceptZero' }).format(needNumber(n));
      },
      /* Calendar years have no grouping: 2024, never 2,024. */
      year: function (n) {
        return numberFormat({ useGrouping: false, maximumFractionDigits: 0 }).format(needNumber(n));
      },
      /* Short form for axis ticks: 250K, 1M (Arabic: thousand and million words). */
      compact: function (n) {
        return numberFormat({ notation: 'compact', maximumFractionDigits: 0 }).format(needNumber(n));
      },
      /* '2024-Q1' -> 'Q1 2024' or the Arabic wording */
      quarter: function (label) {
        var match = /^(\d{4})-Q([1-4])$/.exec(label);
        if (!match) throw new RangeError('Invalid quarter label: ' + label);
        var q = Number(match[2]);
        var year = formatter.year(Number(match[1]));
        return lang === 'ar' ? 'الربع ' + AR_ORDINALS[q] + ' ' + year : 'Q' + formatter.integer(q) + ' ' + year;
      },
      /* The same label split into lines for an axis tick. */
      quarterLines: function (label, compact) {
        var match = /^(\d{4})-Q([1-4])$/.exec(label);
        if (!match) throw new RangeError('Invalid quarter label: ' + label);
        var q = Number(match[2]);
        var year = formatter.year(Number(match[1]));
        if (lang === 'ar') {
          return compact ? ['الربع', AR_ORDINALS[q], year] : ['الربع ' + AR_ORDINALS[q], year];
        }
        return ['Q' + formatter.integer(q), year];
      },
      /* '2026-10-14' -> '14 October 2026' or the Arabic form, Gregorian calendar. */
      date: function (iso) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) throw new RangeError('Invalid date: ' + iso);
        var moment = new Date(iso + 'T00:00:00Z');
        if (Number.isNaN(moment.getTime())) throw new RangeError('Invalid date: ' + iso);
        return new Intl.DateTimeFormat(dateLocale, { dateStyle: 'long', timeZone: 'UTC' }).format(moment);
      }
    };
    cache[key] = formatter;
    return formatter;
  }

  return { LANGUAGES: LANGUAGES, DIGIT_STYLES: DIGIT_STYLES, makeFormatter: makeFormatter };
});
