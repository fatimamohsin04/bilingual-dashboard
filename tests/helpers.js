/* Shared helpers for the tests. Nothing here is used by the dashboard. */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

/* The generated data script sets BD.data on the global object. */
function loadBrowserData() {
  require(path.join(ROOT, 'src', 'data.generated.js'));
  return globalThis.BD.data;
}

/* The source figures, read straight from data/tourism.csv with a plain split.
   This is deliberately not the dashboard's own CSV reader, so the two can
   disagree. The file has no quoted fields; the test fails if that changes. */
function independentRows() {
  const text = fs.readFileSync(path.join(ROOT, 'data', 'tourism.csv'), 'utf8');
  if (text.includes('"')) throw new Error('data/tourism.csv now has quoted fields; the plain split in this helper is no longer valid');
  const lines = text.split(/\r?\n/).filter((line) => line.length > 0);
  const header = lines[0].split(',');
  return lines.slice(1).map((line) => {
    const cells = line.split(',');
    const row = {};
    header.forEach((name, i) => {
      row[name] = name === 'quarter' ? cells[i] : Number(cells[i]);
    });
    return row;
  });
}

const ARABIC_INDIC = '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669';

function toArabicIndic(text) {
  return text
    .replace(/[0-9]/g, (d) => ARABIC_INDIC[Number(d)])
    .replace(/,/g, '\u066C')
    .replace(/\./g, '\u066B');
}

/* Turns a displayed number back into a JavaScript number: Arabic-Indic digits
   to 0-9, Arabic separators to , and ., direction marks removed. */
function normalizeText(text) {
  return text
    .replace(/[\u0660-\u0669]/g, (d) => String(ARABIC_INDIC.indexOf(d)))
    .replace(/[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/\u066C/g, ',')
    .replace(/\u066B/g, '.')
    .replace(/[\u2212\u2012-\u2014]/g, '-');
}

function parseDisplayed(text) {
  const s = normalizeText(text).replace(/[%\u066A\s,]/g, '');
  if (!/^[+-]?\d+(\.\d+)?$/.test(s)) throw new Error('Cannot read a number from ' + JSON.stringify(text));
  return Number(s);
}

/* Every number written in a sentence, as JavaScript numbers. */
function extractNumbers(text) {
  const s = normalizeText(text);
  const found = s.match(/(?<![\w.])[+-]?\d[\d,]*(?:\.\d+)?/g) || [];
  return found.map((token) => Number(token.replace(/,/g, '')));
}

function decimalsShown(text) {
  const s = normalizeText(text);
  const m = /\.(\d+)/.exec(s);
  return m ? m[1].length : 0;
}

/* Attributes of one tag, as an object. */
function attrs(tag) {
  const out = {};
  const pattern = /([\w:-]+)="([^"]*)"/g;
  let match;
  while ((match = pattern.exec(tag)) !== null) out[match[1]] = match[2];
  return out;
}

/* All opening tags of a name, with their attributes and the text up to the closing tag. */
function elements(html, name) {
  const pattern = new RegExp('<' + name + '\\b([^>]*)>([\\s\\S]*?)</' + name + '>', 'g');
  const out = [];
  let match;
  while ((match = pattern.exec(html)) !== null) {
    out.push({ attrs: attrs('<' + name + match[1] + '>'), text: match[2].replace(/<[^>]+>/g, '') });
  }
  return out;
}

/* Self-closing or empty-element tags such as <line .../> and <rect .../> */
function selfClosing(html, name) {
  const pattern = new RegExp('<' + name + '\\b([^>]*?)/?>', 'g');
  const out = [];
  let match;
  while ((match = pattern.exec(html)) !== null) out.push(attrs('<' + name + match[1] + '>'));
  return out;
}

function unescapeHtml(text) {
  return text.replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
}

module.exports = {
  ROOT,
  loadBrowserData,
  independentRows,
  toArabicIndic,
  normalizeText,
  parseDisplayed,
  extractNumbers,
  decimalsShown,
  attrs,
  elements,
  selfClosing,
  unescapeHtml
};
