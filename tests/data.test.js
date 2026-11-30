'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { ROOT, loadBrowserData, independentRows } = require('./helpers.js');
const { parseCsv, parseTable } = require('../src/csv.js');
const { loadTourismRows, COLUMNS } = require('../src/data.js');
const { buildDataFile } = require('../scripts/build-data.js');

const csvText = fs.readFileSync(path.join(ROOT, 'data', 'tourism.csv'), 'utf8');

function sha256File(...parts) {
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, ...parts))).digest('hex');
}

test('the data the page uses has the same figures as data/tourism.csv', () => {
  const source = independentRows();
  const used = loadBrowserData().rows;
  assert.equal(source.length, 5);
  assert.equal(used.length, source.length);
  source.forEach((row, i) => {
    COLUMNS.forEach((name) => {
      assert.equal(used[i][name], row[name], `${row.quarter} ${name}`);
    });
  });
});

test('derived columns equal the ones the tourism analysis project computed with Python', () => {
  const reference = fs
    .readFileSync(path.join(ROOT, 'data', 'reference', 'quarterly.csv'), 'utf8')
    .trim()
    .split(/\r?\n/);
  const header = reference[0].split(',');
  const used = loadBrowserData().rows;
  reference.slice(1).forEach((line, i) => {
    const cells = line.split(',');
    const ref = Object.fromEntries(header.map((name, k) => [name, name === 'quarter' ? cells[k] : Number(cells[k])]));
    assert.equal(used[i].quarter, ref.quarter);
    assert.equal(used[i].total_employees, ref.total_employees);
    assert.ok(Math.abs(used[i].saudi_share_pct - ref.saudi_share_pct) < 1e-9, `share ${ref.quarter}`);
  });
});

test('the quarter-to-quarter changes in the reference file match the page data', () => {
  const reference = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'reference', 'quarterly_changes.json'), 'utf8'));
  const used = loadBrowserData().rows;
  const { percentChange, percentagePointChange } = require('../src/stats.js');
  reference.forEach((ref, i) => {
    assert.equal(ref.quarter, used[i].quarter);
    assert.equal(ref.total_employees, used[i].total_employees);
    if (i === 0) {
      assert.equal(ref.employment_change_qoq, null);
      return;
    }
    assert.equal(ref.employment_change_qoq, used[i].total_employees - used[i - 1].total_employees);
    const pct = percentChange(used[i - 1].total_employees, used[i].total_employees);
    assert.ok(Math.abs(pct - ref.employment_change_qoq_pct) <= 0.005 + 1e-9, `qoq percent ${ref.quarter}`);
    assert.equal(percentagePointChange(used[i - 1].hotel_occupancy_pct, used[i].hotel_occupancy_pct), ref.hotel_change_qoq_pp);
  });
});

test('the whole-period changes match the metrics file of the tourism analysis project', () => {
  const metrics = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'reference', 'metrics.json'), 'utf8'));
  const rows = loadBrowserData().rows;
  const a = rows[0];
  const b = rows[rows.length - 1];
  const { percentChange, percentagePointChange } = require('../src/stats.js');
  assert.ok(Math.abs(percentagePointChange(a.hotel_occupancy_pct, b.hotel_occupancy_pct) - metrics.hotel_occupancy_change_pp) < 1e-9);
  assert.ok(Math.abs(percentagePointChange(a.apartment_occupancy_pct, b.apartment_occupancy_pct) - metrics.apartment_occupancy_change_pp) < 1e-9);
  assert.equal(b.total_employees - a.total_employees, metrics.employment_change);
  assert.ok(Math.abs(percentChange(a.total_employees, b.total_employees) - metrics.employment_change_pct) < 1e-9);
  assert.equal(b.saudi_employees - a.saudi_employees, metrics.saudi_employment_change);
  assert.equal(b.non_saudi_employees - a.non_saudi_employees, metrics.non_saudi_employment_change);
});

test('src/data.generated.js is up to date with data/tourism.csv and data/sources.json', () => {
  const onDisk = fs.readFileSync(path.join(ROOT, 'src', 'data.generated.js'), 'utf8');
  assert.equal(onDisk, buildDataFile());
});

test('the copied data files are unchanged: checksums match the recorded ones', () => {
  const listed = fs
    .readFileSync(path.join(ROOT, 'data', 'CHECKSUMS.sha256'), 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const m = /^([0-9a-f]{64}) {2}(.+)$/.exec(line);
      assert.ok(m, 'bad checksum line: ' + line);
      return { hash: m[1], file: m[2] };
    });
  assert.ok(listed.length >= 6, 'expected at least six listed files');
  const onDisk = fs.readdirSync(path.join(ROOT, 'data', 'reference')).map((f) => 'reference/' + f).concat(['tourism.csv', 'sources.json', 'DICTIONARY.md']).sort();
  assert.deepEqual(listed.map((l) => l.file).sort(), onDisk, 'every copied file is listed, and every listed file exists');
  listed.forEach(({ hash, file }) => {
    assert.equal(sha256File('data', ...file.split('/')), hash, file);
  });
});

test('the copies equal the originals in the tourism analysis project (skipped when that folder is not beside this one)', (t) => {
  const sibling = path.resolve(ROOT, '..', 'saudi-tourism-analysis');
  if (!fs.existsSync(sibling)) {
    t.skip('saudi-tourism-analysis folder not found beside this project');
    return;
  }
  const pairs = [
    [['data', 'tourism.csv'], ['data', 'tourism.csv']],
    [['data', 'sources.json'], ['data', 'sources.json']],
    [['data', 'DICTIONARY.md'], ['data', 'DICTIONARY.md']],
    [['data', 'reference', 'quarterly.csv'], ['outputs', 'quarterly.csv']],
    [['data', 'reference', 'quarterly_changes.json'], ['outputs', 'quarterly_changes.json']],
    [['data', 'reference', 'metrics.json'], ['outputs', 'metrics.json']],
    [['data', 'reference', 'source-project-findings.md'], ['reports', 'findings.md']]
  ];
  pairs.forEach(([mine, theirs]) => {
    const original = crypto.createHash('sha256').update(fs.readFileSync(path.join(sibling, ...theirs))).digest('hex');
    assert.equal(sha256File(...mine), original, mine.join('/'));
  });
});

test('the source note keeps its retrieval date and the mirror warning', () => {
  const source = loadBrowserData().source;
  assert.equal(source.retrieved, '2026-10-14');
  assert.match(source.retrieval_note, /mirror is not the publisher/);
});

/* ---- the CSV reader ---- */

test('csv reader: quoted fields, doubled quotes, embedded commas and line breaks', () => {
  const rows = parseCsv('a,b,c\r\n"x, y","say ""hi""","line1\nline2"\r\n1,2,3\r\n');
  assert.deepEqual(rows, [
    ['a', 'b', 'c'],
    ['x, y', 'say "hi"', 'line1\nline2'],
    ['1', '2', '3']
  ]);
});

test('csv reader: byte order mark, LF line ends, no final newline, empty fields', () => {
  assert.deepEqual(parseCsv('﻿a,b\n1,\n3,4'), [['a', 'b'], ['1', ''], ['3', '4']]);
});

test('csv reader: an unterminated quote is an error', () => {
  assert.throws(() => parseCsv('a,b\n"1,2\n'), /quoted field/);
});

test('csv table: wrong header, short row and long row are errors', () => {
  assert.throws(() => parseTable('a,c\n1,2\n', ['a', 'b']), /header/);
  assert.throws(() => parseTable('a,b\n1\n', ['a', 'b']), /row 2/);
  assert.throws(() => parseTable('a,b\n1,2,3\n', ['a', 'b']), /row 2/);
});

/* ---- the data checks: every bad file must be refused ---- */

function withRow(changeLast) {
  const lines = csvText.trim().split(/\r?\n/);
  const cells = lines[lines.length - 1].split(',');
  changeLast(cells);
  lines[lines.length - 1] = cells.join(',');
  return lines.join('\n') + '\n';
}

test('data check: the real file loads', () => {
  const rows = loadTourismRows(csvText);
  assert.equal(rows.length, 5);
  assert.equal(rows[0].total_employees, 944299);
});

test('data check: refuses a duplicate quarter', () => {
  const lines = csvText.trim().split(/\r?\n/);
  assert.throws(() => loadTourismRows(csvText.trim() + '\n' + lines[1] + '\n'), /Duplicate quarter/);
});

test('data check: refuses a blank number', () => {
  assert.throws(() => loadTourismRows(withRow((c) => (c[1] = ''))), /Bad value/);
});

test('data check: refuses a negative number and a number with text in it', () => {
  assert.throws(() => loadTourismRows(withRow((c) => (c[5] = '-5'))), /Bad value/);
  assert.throws(() => loadTourismRows(withRow((c) => (c[2] = '5O.1'))), /Bad value/);
});

test('data check: refuses a percentage above 100', () => {
  assert.throws(() => loadTourismRows(withRow((c) => (c[1] = '100.5'))), /above 100/);
});

test('data check: refuses a decimal employee count', () => {
  assert.throws(() => loadTourismRows(withRow((c) => (c[5] = '243369.5'))), /Bad value/);
});

test('data check: refuses a bad quarter label', () => {
  assert.throws(() => loadTourismRows(withRow((c) => (c[0] = '2025-Q5'))), /Invalid quarter/);
  assert.throws(() => loadTourismRows(withRow((c) => (c[0] = '2025Q1'))), /Invalid quarter/);
});

test('data check: refuses quarters that skip one', () => {
  assert.throws(() => loadTourismRows(withRow((c) => (c[0] = '2025-Q3'))), /not consecutive/);
});

test('data check: refuses a file with no observations', () => {
  assert.throws(() => loadTourismRows(COLUMNS.join(',') + '\n'), /no observations/);
});
