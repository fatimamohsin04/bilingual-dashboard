'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { KEYMAP, chartKeyTable, resolveKey } = require('../src/keys.js');
const { resolvePrefs, readStored, writeStored, ALLOWED } = require('../src/prefs.js');
const { strings } = require('../src/i18n.js');

const LINE = { kind: 'grid', series: 2, points: 5 };
const LIST = { kind: 'list', count: 5 };

test('every keyboard map entry has a description in both languages', () => {
  KEYMAP.forEach((entry) => {
    assert.ok(strings.en['kb.' + entry.id], entry.id);
    assert.ok(strings.ar['kb.' + entry.id], entry.id);
    assert.ok(entry.keys.ltr.length > 0 && entry.keys.rtl.length > 0);
  });
});

test('left to right: ArrowRight goes to the next quarter, ArrowLeft to the previous', () => {
  assert.deepEqual(resolveKey(LINE, 0, 'ArrowRight', 'ltr'), { handled: true, index: 1 });
  assert.deepEqual(resolveKey(LINE, 3, 'ArrowLeft', 'ltr'), { handled: true, index: 2 });
});

test('right to left: ArrowLeft goes to the next quarter, because time runs leftwards', () => {
  assert.deepEqual(resolveKey(LINE, 0, 'ArrowLeft', 'rtl'), { handled: true, index: 1 });
  assert.deepEqual(resolveKey(LINE, 3, 'ArrowRight', 'rtl'), { handled: true, index: 2 });
});

test('movement stops at the ends and does not wrap', () => {
  assert.equal(resolveKey(LINE, 4, 'ArrowRight', 'ltr').index, 4);
  assert.equal(resolveKey(LINE, 0, 'ArrowLeft', 'ltr').index, 0);
  assert.equal(resolveKey(LINE, 9, 'ArrowRight', 'ltr').index, 9);
  assert.equal(resolveKey(LINE, 5, 'ArrowLeft', 'ltr').index, 5);
  assert.equal(resolveKey(LIST, 4, 'ArrowDown', 'ltr').index, 4);
  assert.equal(resolveKey(LIST, 0, 'ArrowUp', 'ltr').index, 0);
});

test('line charts: ArrowDown and ArrowUp switch the line at the same quarter', () => {
  assert.equal(resolveKey(LINE, 2, 'ArrowDown', 'ltr').index, 7);
  assert.equal(resolveKey(LINE, 7, 'ArrowUp', 'ltr').index, 2);
  assert.equal(resolveKey(LINE, 7, 'ArrowDown', 'ltr').index, 7);
});

test('Home and End go to the first and last quarter of the current line', () => {
  assert.equal(resolveKey(LINE, 7, 'Home', 'ltr').index, 5);
  assert.equal(resolveKey(LINE, 6, 'End', 'rtl').index, 9);
  assert.equal(resolveKey(LIST, 3, 'Home', 'ltr').index, 0);
  assert.equal(resolveKey(LIST, 1, 'End', 'ltr').index, 4);
});

test('bar charts: vertical arrows move one bar, and the reading-direction arrow does too', () => {
  assert.equal(resolveKey(LIST, 1, 'ArrowDown', 'ltr').index, 2);
  assert.equal(resolveKey(LIST, 1, 'ArrowUp', 'rtl').index, 0);
  assert.equal(resolveKey(LIST, 1, 'ArrowRight', 'ltr').index, 2);
  assert.equal(resolveKey(LIST, 1, 'ArrowLeft', 'rtl').index, 2);
});

test('other keys are not handled', () => {
  ['Tab', 'Enter', 'a', 'PageDown', 'Escape'].forEach((key) => {
    assert.deepEqual(resolveKey(LINE, 3, key, 'ltr'), { handled: false, index: 3 });
  });
});

test('the two chart key tables cover the same six actions', () => {
  const ltr = Object.values(chartKeyTable('ltr')).sort();
  const rtl = Object.values(chartKeyTable('rtl')).sort();
  assert.deepEqual(ltr, rtl);
  assert.equal(new Set(ltr).size, 6);
});

/* ---- preferences ---- */

test('prefs: the address wins over the saved choice, which wins over the browser language', () => {
  assert.deepEqual(resolvePrefs({ search: '?lang=ar&digits=arab&theme=dark', stored: { lang: 'en', digits: 'latn', theme: 'light' }, browserLanguage: 'en-US' }), {
    lang: 'ar',
    digits: 'arab',
    theme: 'dark'
  });
  assert.deepEqual(resolvePrefs({ search: '', stored: { lang: 'ar', digits: 'arab', theme: 'light' }, browserLanguage: 'en-US' }), {
    lang: 'ar',
    digits: 'arab',
    theme: 'light'
  });
  assert.deepEqual(resolvePrefs({ search: '', stored: {}, browserLanguage: 'ar-SA' }), { lang: 'ar', digits: 'latn', theme: 'auto' });
  assert.deepEqual(resolvePrefs({ search: '', stored: {}, browserLanguage: 'en-GB' }), { lang: 'en', digits: 'latn', theme: 'auto' });
});

test('prefs: wrong values are ignored, not trusted', () => {
  assert.deepEqual(resolvePrefs({ search: '?lang=fr&digits=deva&theme=pink', stored: { lang: '<b>', digits: null, theme: 'x' }, browserLanguage: '' }), {
    lang: 'en',
    digits: 'latn',
    theme: 'auto'
  });
  assert.equal(resolvePrefs({ search: '?lang=%E0%A4%A', stored: {}, browserLanguage: 'en' }).lang, 'en');
  assert.equal(resolvePrefs({ search: undefined, stored: undefined, browserLanguage: undefined }).lang, 'en');
});

test('prefs: storage that throws or is missing does not break anything', () => {
  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.deepEqual(readStored(broken), { lang: null, digits: null, theme: null });
  assert.deepEqual(readStored(null), { lang: null, digits: null, theme: null });
  assert.equal(writeStored(broken, 'lang', 'ar'), false);
  assert.equal(writeStored(null, 'lang', 'ar'), false);
});

test('prefs: only allowed values are saved', () => {
  const saved = {};
  const memory = { getItem: (k) => (k in saved ? saved[k] : null), setItem: (k, v) => (saved[k] = v) };
  assert.equal(writeStored(memory, 'lang', 'ar'), true);
  assert.equal(writeStored(memory, 'lang', 'xx'), false);
  assert.equal(writeStored(memory, 'colour', 'red'), false);
  assert.deepEqual(readStored(memory), { lang: 'ar', digits: null, theme: null });
  assert.deepEqual(Object.keys(ALLOWED), ['lang', 'digits', 'theme']);
});
