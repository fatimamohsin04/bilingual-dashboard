'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, loadBrowserData } = require('./helpers.js');
const stats = require('../src/stats.js');

const known = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'known-answers.json'), 'utf8'));
const rows = loadBrowserData().rows;

function close(actual, expectedText, tolerance, label) {
  const expected = Number(expectedText);
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: got ${actual}, expected ${expectedText}`);
}

test('known answers from the Python run: percentage points', () => {
  const first = rows[0];
  const last = rows[rows.length - 1];
  assert.equal(stats.percentagePointChange(first.hotel_occupancy_pct, last.hotel_occupancy_pct), Number(known.percentagePoints.hotelFirstToLast));
  assert.equal(stats.percentagePointChange(first.apartment_occupancy_pct, last.apartment_occupancy_pct), Number(known.percentagePoints.apartmentFirstToLast));
  known.percentagePoints.hotelQuarterToQuarter.forEach((expected, i) => {
    assert.equal(
      stats.percentagePointChange(rows[i].hotel_occupancy_pct, rows[i + 1].hotel_occupancy_pct),
      Number(expected),
      `hotel step ${i + 1}`
    );
  });
});

test('known answers from the Python run: percent change of employees', () => {
  const first = rows[0];
  const last = rows[rows.length - 1];
  close(stats.percentChange(first.total_employees, last.total_employees), known.employeePercentChange.total, 1e-9, 'total');
  close(stats.percentChange(first.saudi_employees, last.saudi_employees), known.employeePercentChange.saudi, 1e-9, 'Saudi');
  close(stats.percentChange(first.non_saudi_employees, last.non_saudi_employees), known.employeePercentChange.nonSaudi, 1e-9, 'non-Saudi');
  assert.equal(last.total_employees - first.total_employees, known.employeeChange.total);
});

test('known answers from the Python run: Saudi share and its change in points', () => {
  rows.forEach((row, i) => {
    close(stats.shareOf(row.saudi_employees, row.total_employees), known.saudiSharePercent[i], 1e-9, `Saudi share ${row.quarter}`);
    close(row.non_saudi_share_pct, known.nonSaudiSharePercent[i], 1e-9, `non-Saudi share ${row.quarter}`);
    assert.equal(row.total_employees, known.totals[i]);
  });
  const change = stats.percentagePointChange(rows[0].saudi_share_pct, rows[rows.length - 1].saudi_share_pct, 2);
  assert.equal(change, Number(known.saudiSharePointChangeRoundedTo2));
});

test('hand-checked cases', () => {
  assert.equal(stats.percentChange(200, 250), 25);
  assert.equal(stats.percentChange(50, 40), -20);
  assert.equal(stats.percentChange(80, 80), 0);
  assert.equal(stats.percentagePointChange(10, 12.5), 2.5);
  assert.equal(stats.percentagePointChange(12.5, 10), -2.5);
  assert.equal(stats.percentagePointChange(40, 40), 0);
  assert.equal(stats.shareOf(1, 4), 25);
  assert.equal(stats.shareOf(0, 9), 0);
  assert.equal(stats.shareOf(9, 9), 100);
});

test('percentage points are not percent: 40% to 50% is 10 points and 25 percent', () => {
  assert.equal(stats.percentagePointChange(40, 50), 10);
  assert.equal(stats.percentChange(40, 50), 25);
});

test('the float noise in 63.0 - 60.9 is removed, and the result is never -0', () => {
  assert.notEqual(63.0 - 60.9, 2.1);
  assert.equal(stats.percentagePointChange(60.9, 63.0), 2.1);
  assert.equal(Object.is(stats.percentagePointChange(5.1, 5.1), 0), true);
  assert.equal(Object.is(stats.roundTo(-0.0004, 2), 0), true);
});

test('percent change refuses a zero or negative start and bad numbers', () => {
  assert.throws(() => stats.percentChange(0, 5), RangeError);
  assert.throws(() => stats.percentChange(-3, 5), RangeError);
  assert.throws(() => stats.percentChange(NaN, 5), TypeError);
  assert.throws(() => stats.percentagePointChange('5', 6), TypeError);
  assert.throws(() => stats.shareOf(5, 0), RangeError);
  assert.throws(() => stats.shareOf(6, 5), RangeError);
  assert.throws(() => stats.shareOf(-1, 5), RangeError);
});

test('decimal places and direction', () => {
  assert.equal(stats.decimalPlaces(60.9), 1);
  assert.equal(stats.decimalPlaces(63), 0);
  assert.equal(stats.decimalPlaces(1.25), 2);
  assert.equal(stats.decimalPlaces(1e-7), 7);
  assert.equal(stats.direction(0.1), 'up');
  assert.equal(stats.direction(-0.1), 'down');
  assert.equal(stats.direction(0), 'flat');
});

test('extremes pick the first of equal values; trend shapes', () => {
  assert.deepEqual(stats.extremes([3, 1, 1, 9, 9]), { minIndex: 1, maxIndex: 3 });
  assert.throws(() => stats.extremes([]), RangeError);
  assert.equal(stats.trendShape([1, 2, 3]), 'rising');
  assert.equal(stats.trendShape([3, 2, 1]), 'falling');
  assert.equal(stats.trendShape([1, 3, 2]), 'mixed');
  assert.equal(stats.trendShape([1, 1, 2]), 'mixed');
});

test('axis ticks: multiples of 1, 2 or 5 that cover the data', () => {
  assert.deepEqual(stats.niceTicks(46.1, 63.0, 5), { min: 45, max: 65, step: 5, ticks: [45, 50, 55, 60, 65] });
  assert.deepEqual(stats.niceTicks(0, 5.2, 5).ticks, [0, 2, 4, 6]);
  assert.deepEqual(stats.niceTicks(0, 983253, 5).ticks, [0, 200000, 400000, 600000, 800000, 1000000]);
  assert.deepEqual(stats.niceTicks(0, 983253, 2).ticks, [0, 500000, 1000000]);
  assert.deepEqual(stats.niceTicks(-1.7536, 6.2157, 5).ticks, [-2, 0, 2, 4, 6, 8]);
  const t = stats.niceTicks(0.1, 0.45, 5);
  assert.ok(t.min <= 0.1 && t.max >= 0.45);
  assert.equal(t.ticks.length - 1 <= 5, true);
  assert.throws(() => stats.niceTicks(5, 1, 5), RangeError);
});
