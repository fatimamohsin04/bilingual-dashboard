'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, loadBrowserData } = require('./helpers.js');
const { strings, t, placeholders } = require('../src/i18n.js');
const { buildSpec } = require('../src/spec.js');

const ARABIC_LETTER = /[ء-ي]/;
/* These texts are the same in both languages or are names kept in their own script. */
const SAME_IN_BOTH = ['opt.en', 'opt.ar', 'opt.latn', 'opt.arab'];

/* The English source texts come from data/sources.json, so these five exist only in Arabic. */
const ARABIC_ONLY = ['src.publisherName', 'src.scopeText', 'src.methodText', 'src.checkText', 'src.reuseText'];

test('both languages have the same keys; the only extras are the Arabic versions of the source note', () => {
  const en = Object.keys(strings.en).sort();
  const ar = Object.keys(strings.ar).filter((k) => !ARABIC_ONLY.includes(k)).sort();
  assert.deepEqual(ar, en);
  assert.deepEqual(Object.keys(strings.ar).filter((k) => !(k in strings.en)).sort(), ARABIC_ONLY.slice().sort());
  assert.ok(en.length > 100);
});

test('both languages use the same {placeholders} in every shared text', () => {
  Object.keys(strings.en).forEach((key) => {
    assert.deepEqual(placeholders(strings.ar[key]), placeholders(strings.en[key]), key);
  });
});

test('no text is empty and none keeps a working note', () => {
  ['en', 'ar'].forEach((lang) => {
    Object.entries(strings[lang]).forEach(([key, value]) => {
      assert.ok(value.trim().length > 0, `${lang} ${key} is empty`);
      assert.equal(/TODO|FIXME|lorem|xxx/i.test(value), false, `${lang} ${key}`);
    });
  });
});

test('Arabic texts contain Arabic letters (except the ones kept in Latin script and the ones that hold only values)', () => {
  const latinInArabic = [];
  Object.entries(strings.ar).forEach(([key, value]) => {
    if (SAME_IN_BOTH.includes(key)) return;
    const withoutValues = value.replace(/\{\w+\}/g, '');
    const hasLetters = /[A-Za-zء-ي]/.test(withoutValues);
    if (hasLetters && !ARABIC_LETTER.test(withoutValues)) latinInArabic.push(key);
    if (!hasLetters && key !== 'lbl.line') latinInArabic.push(key);
  });
  assert.deepEqual(latinInArabic, []);
});

test('English texts contain no Arabic letters except the language name', () => {
  Object.entries(strings.en).forEach(([key, value]) => {
    if (key === 'opt.ar') return;
    assert.equal(ARABIC_LETTER.test(value), false, key);
  });
});

test('t() fills values and refuses a missing key, a missing value and an unknown language', () => {
  assert.equal(t('en', 'chart.pos', { pos: '2', n: '5' }), '2 of 5');
  assert.equal(t('ar', 'chart.pos', { pos: '2', n: '5' }), '2 من 5');
  assert.throws(() => t('en', 'no.such.key'), /Missing text/);
  assert.throws(() => t('en', 'chart.pos', { pos: '2' }), /Missing value/);
  assert.throws(() => t('fr', 'chart.pos', {}), /Unknown language/);
});

test('every text the page builds is free of unfilled braces, in all four modes', () => {
  const data = loadBrowserData();
  ['en', 'ar'].forEach((lang) => {
    ['latn', 'arab'].forEach((digits) => {
      const spec = buildSpec(data, lang, digits);
      const text = JSON.stringify(spec, (k, v) => (typeof v === 'function' ? undefined : v));
      assert.equal(/\{\w+\}/.test(text), false, `${lang}/${digits}`);
      assert.equal(/undefined|NaN|\[object/.test(text), false, `${lang}/${digits}`);
    });
  });
});

test('the English source texts on the page are the ones in data/sources.json', () => {
  const data = loadBrowserData();
  const spec = buildSpec(data, 'en', 'latn');
  const file = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'sources.json'), 'utf8'));
  assert.equal(spec.source.publisher, file.publisher);
  assert.equal(spec.source.publication, file.title);
  assert.equal(spec.source.url, file.url);
  assert.equal(spec.source.scope, file.scope);
  assert.equal(spec.source.method, file.method);
  assert.equal(spec.source.check, file.retrieval_note);
  assert.equal(spec.source.reuse, file.reuse);
  file.columns && Object.values(file.columns).forEach((ref, i) => assert.equal(spec.source.figures[i].text, ref));
  assert.equal(spec.source.retrieved, '14 October 2026');
});

test('the Arabic source section shows the retrieval date and the period with the chosen digits', () => {
  const data = loadBrowserData();
  const latn = buildSpec(data, 'ar', 'latn').source;
  const arab = buildSpec(data, 'ar', 'arab').source;
  assert.ok(latn.retrieved.includes('2026'));
  assert.ok(arab.retrieved.includes('٢٠٢٦'));
  assert.ok(latn.scope.includes('2025'));
  assert.ok(arab.scope.includes('٢٠٢٥'));
});

test('the English limits are the sentences in the tourism project notes (verbatim ones are checked against the copied files)', () => {
  const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8').replace(/\s+/g, ' ');
  const notes = {
    findings: read('data', 'reference', 'source-project-findings.md'),
    dictionary: read('data', 'DICTIONARY.md')
  };
  const verbatim = [
    ['limit.city', 'findings'],
    ['limit.stock', 'findings'],
    ['limit.average', 'findings'],
    ['limit.cause', 'findings'],
    ['limit.aggregate', 'dictionary'],
    ['limit.recent', 'findings']
  ];
  verbatim.forEach(([key, file]) => {
    assert.ok(notes[file].includes(strings.en[key]), `${key} is not a sentence of the ${file} note`);
  });
  /* the Figure 3 note: its first two sentences are verbatim, the rest is a paraphrase */
  const figure3 = strings.en['limit.figure3'].replace(/’/g, "'");
  const firstTwo = figure3.split('. ').slice(0, 2).join('. ') + '.';
  assert.ok(notes.dictionary.includes(firstTwo), 'Figure 3 sentences differ from DICTIONARY.md');
});

test('the percentage-point limit is a sentence of the tourism project README (checked when that folder is beside this one)', (t) => {
  const readme = path.resolve(ROOT, '..', 'saudi-tourism-analysis', 'README.md');
  if (!fs.existsSync(readme)) {
    t.skip('saudi-tourism-analysis folder not found beside this project');
    return;
  }
  const text = fs.readFileSync(readme, 'utf8').replace(/\s+/g, ' ');
  assert.ok(text.includes(strings.en['limit.pp']));
});

test('the count in the limits text equals the number of rows, and the notes say "five"', () => {
  const data = loadBrowserData();
  assert.equal(data.rows.length, 5);
  const findings = fs.readFileSync(path.join(ROOT, 'data', 'reference', 'source-project-findings.md'), 'utf8');
  assert.ok(findings.includes('The data contains five quarterly observations.'));
  assert.ok(buildSpec(data, 'en', 'latn').source.limits.includes('The data contains 5 quarterly observations.'));
});
