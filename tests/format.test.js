'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { independentRows, toArabicIndic, parseDisplayed, normalizeText } = require('./helpers.js');
const { makeFormatter } = require('../src/format.js');

const COMBINATIONS = [
  ['en', 'latn'],
  ['en', 'arab'],
  ['ar', 'latn'],
  ['ar', 'arab']
];

const LATIN_DIGIT = /[0-9]/;
const ARABIC_DIGIT = /[٠-٩]/;

test('integers: grouping follows the locale and the digit style', () => {
  assert.equal(makeFormatter('en', 'latn').integer(247713), '247,713');
  assert.equal(makeFormatter('ar', 'latn').integer(247713), '247,713');
  assert.equal(makeFormatter('en', 'arab').integer(247713), toArabicIndic('247,713'));
  assert.equal(makeFormatter('ar', 'arab').integer(247713), toArabicIndic('247,713'));
  assert.equal(makeFormatter('en', 'latn').integer(983253), '983,253');
  assert.equal(makeFormatter('en', 'latn').integer(5), '5');
  assert.equal(makeFormatter('en', 'latn').integer(1000000), '1,000,000');
});

test('decimals keep their trailing zero: 63.0 is shown as 63.0', () => {
  COMBINATIONS.forEach(([lang, digits]) => {
    const f = makeFormatter(lang, digits);
    assert.equal(parseDisplayed(f.decimal(63, 1)), 63);
    assert.match(normalizeText(f.decimal(63, 1)), /^63\.0$/, `${lang}/${digits}`);
    assert.match(normalizeText(f.decimal(4.1, 1)), /^4\.1$/);
  });
});

test('Arabic-Indic digits: no Western digit appears, and the other way round', () => {
  COMBINATIONS.forEach(([lang, digits]) => {
    const f = makeFormatter(lang, digits);
    const samples = [f.integer(247713), f.decimal(60.9, 1), f.percent(60.9, 1), f.signedPercent(-1.75, 1), f.year(2024), f.quarter('2024-Q3'), f.date('2026-10-14')];
    samples.forEach((s) => {
      if (digits === 'arab') assert.equal(LATIN_DIGIT.test(s), false, `${lang}/${digits}: ${s}`);
      else assert.equal(ARABIC_DIGIT.test(s), false, `${lang}/${digits}: ${s}`);
    });
  });
});

test('decimal and group separators change with the digit style', () => {
  assert.equal(makeFormatter('en', 'latn').decimal(60.9, 1), '60.9');
  assert.equal(makeFormatter('ar', 'latn').decimal(60.9, 1), '60.9');
  assert.equal(makeFormatter('ar', 'arab').decimal(60.9, 1), '٦٠٫٩');
  assert.equal(makeFormatter('en', 'arab').integer(1234), '١٬٢٣٤');
});

test('percent signs: % in English, the Arabic percent sign in Arabic', () => {
  assert.equal(makeFormatter('en', 'latn').percent(60.9, 1), '60.9%');
  assert.ok(makeFormatter('ar', 'latn').percent(60.9, 1).includes('٪'));
  assert.ok(makeFormatter('ar', 'arab').percent(60.9, 1).includes('٪'));
  assert.equal(makeFormatter('ar', 'latn').percent(60.9, 1).includes('%'), false);
});

test('every source figure is shown with its value intact, in all four modes', () => {
  const rows = independentRows();
  COMBINATIONS.forEach(([lang, digits]) => {
    const f = makeFormatter(lang, digits);
    rows.forEach((row) => {
      assert.equal(parseDisplayed(f.percent(row.hotel_occupancy_pct, 1)), row.hotel_occupancy_pct, `${lang}/${digits} hotel`);
      assert.equal(parseDisplayed(f.percent(row.apartment_occupancy_pct, 1)), row.apartment_occupancy_pct);
      assert.equal(parseDisplayed(f.decimal(row.hotel_stay_nights, 1)), row.hotel_stay_nights);
      assert.equal(parseDisplayed(f.decimal(row.apartment_stay_nights, 1)), row.apartment_stay_nights);
      assert.equal(parseDisplayed(f.integer(row.saudi_employees)), row.saudi_employees);
      assert.equal(parseDisplayed(f.integer(row.non_saudi_employees)), row.non_saudi_employees);
      const total = row.saudi_employees + row.non_saudi_employees;
      assert.equal(parseDisplayed(f.integer(total)), total);
    });
  });
});

test('shares rounded to two decimals stay within half a hundredth of the exact value', () => {
  const rows = independentRows();
  COMBINATIONS.forEach(([lang, digits]) => {
    const f = makeFormatter(lang, digits);
    rows.forEach((row) => {
      const total = row.saudi_employees + row.non_saudi_employees;
      const exact = (row.saudi_employees / total) * 100;
      assert.ok(Math.abs(parseDisplayed(f.percent(exact, 2)) - exact) <= 0.005 + 1e-12, `${lang}/${digits} ${row.quarter}`);
    });
  });
});

test('signs: plus, minus, and no sign for zero', () => {
  const en = makeFormatter('en', 'latn');
  assert.equal(en.signedDecimal(2.1, 1), '+2.1');
  assert.equal(en.signedDecimal(-3.8, 1), '-3.8');
  assert.equal(en.signedDecimal(0, 1), '0.0');
  assert.equal(en.signedPercent(-1.7536, 1), '-1.8%');
  assert.equal(en.signedPercent(4.1252, 1), '+4.1%');
  assert.equal(en.signedInteger(-4344), '-4,344');
  assert.equal(en.signedInteger(38954), '+38,954');
  COMBINATIONS.forEach(([lang, digits]) => {
    const f = makeFormatter(lang, digits);
    assert.equal(parseDisplayed(f.signedDecimal(-3.8, 1)), -3.8);
    assert.equal(parseDisplayed(f.signedPercent(-1.7536, 1)), -1.8);
    assert.equal(parseDisplayed(f.signedInteger(-4344)), -4344);
    assert.equal(parseDisplayed(f.signedInteger(43298)), 43298);
  });
});

test('Arabic negative numbers carry a direction mark so the sign stays at the start', () => {
  const ar = makeFormatter('ar', 'arab').signedDecimal(-3.8, 1);
  assert.ok(ar.includes('؜') || ar.includes('‎') || ar.includes('‏'), JSON.stringify(ar));
});

test('years have no grouping separator', () => {
  assert.equal(makeFormatter('en', 'latn').year(2024), '2024');
  assert.equal(makeFormatter('ar', 'latn').year(2024), '2024');
  assert.equal(makeFormatter('ar', 'arab').year(2024), '٢٠٢٤');
});

test('compact axis numbers', () => {
  assert.equal(makeFormatter('en', 'latn').compact(250000), '250K');
  assert.equal(makeFormatter('en', 'latn').compact(1000000), '1M');
  assert.equal(makeFormatter('en', 'latn').compact(0), '0');
  assert.ok(makeFormatter('ar', 'latn').compact(250000).includes('ألف'));
});

test('quarter labels, long and in lines', () => {
  assert.equal(makeFormatter('en', 'latn').quarter('2024-Q1'), 'Q1 2024');
  assert.equal(makeFormatter('en', 'latn').quarter('2025-Q4'), 'Q4 2025');
  assert.equal(makeFormatter('ar', 'latn').quarter('2024-Q3'), 'الربع الثالث 2024');
  assert.equal(makeFormatter('ar', 'arab').quarter('2024-Q3'), 'الربع الثالث ٢٠٢٤');
  assert.deepEqual(makeFormatter('en', 'latn').quarterLines('2024-Q2', false), ['Q2', '2024']);
  assert.deepEqual(makeFormatter('ar', 'latn').quarterLines('2024-Q2', true), ['الربع', 'الثاني', '2024']);
  assert.equal(makeFormatter('ar', 'latn').quarterLines('2024-Q2', false).length, 2);
  assert.throws(() => makeFormatter('en', 'latn').quarter('2024-Q5'), RangeError);
});

test('dates use the Gregorian calendar in both languages', () => {
  assert.equal(makeFormatter('en', 'latn').date('2026-10-14'), '14 October 2026');
  const arLatn = makeFormatter('ar', 'latn').date('2026-10-14');
  assert.equal(arLatn, '14 أكتوبر 2026');
  assert.equal(makeFormatter('ar', 'arab').date('2026-10-14'), toArabicIndic('14') + ' أكتوبر ' + toArabicIndic('2026'));
  assert.equal(arLatn.includes('1448'), false, 'a Hijri year would be 1448');
  assert.equal(makeFormatter('en', 'latn').date('2026-01-01'), '1 January 2026');
  assert.throws(() => makeFormatter('en', 'latn').date('2026-13-40'), RangeError);
  assert.throws(() => makeFormatter('en', 'latn').date('14/10/2026'), RangeError);
});

test('the calendar is pinned to Gregorian in the locale itself, so no browser default can change it', () => {
  COMBINATIONS.forEach(([lang, digits]) => {
    const f = makeFormatter(lang, digits);
    assert.match(f.dateLocale, /-u-ca-gregory-/, `${lang}/${digits} ${f.dateLocale}`);
    assert.equal(new Intl.DateTimeFormat(f.dateLocale).resolvedOptions().calendar, 'gregory');
  });
  /* what an unpinned Arabic (Saudi) locale could give: the Umm al-Qura calendar, whose year is 1448 for this date */
  const islamic = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date('2026-10-14T00:00:00Z'));
  assert.ok(islamic.includes('1448'), 'the Hijri year for 14 October 2026 is 1448: ' + islamic);
});

test('the date is the same day in time zones far west and far east of UTC', () => {
  const original = process.env.TZ;
  try {
    ['America/Los_Angeles', 'Pacific/Kiritimati', 'Asia/Riyadh', 'UTC'].forEach((zone) => {
      process.env.TZ = zone;
      assert.equal(makeFormatter('en', 'latn').date('2026-10-14'), '14 October 2026', zone);
      assert.equal(makeFormatter('ar', 'latn').date('2026-10-14'), '14 أكتوبر 2026', zone);
    });
  } finally {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  }
});

test('formatters refuse unknown languages, unknown digit styles and non-numbers', () => {
  assert.throws(() => makeFormatter('fr', 'latn'), RangeError);
  assert.throws(() => makeFormatter('en', 'deva'), RangeError);
  assert.throws(() => makeFormatter('en', 'latn').integer(NaN), TypeError);
  assert.throws(() => makeFormatter('en', 'latn').percent('60.9', 1), TypeError);
  assert.throws(() => makeFormatter('en', 'latn').decimal(Infinity, 1), TypeError);
});

test('direction follows the language', () => {
  assert.equal(makeFormatter('en', 'latn').dir, 'ltr');
  assert.equal(makeFormatter('ar', 'latn').dir, 'rtl');
});
