'use strict';

/* Checks on the project files: the dashboard loads nothing from outside and
   the reports are present. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('./helpers.js');

function walk(dir, out) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.git') return;
      walk(full, out);
    } else out.push(full);
  });
  return out;
}

const TEXT_EXT = new Set(['.js', '.json', '.md', '.css', '.html', '.py', '.csv', '.txt', '.sha256']);
const files = walk(ROOT, []).filter((f) => TEXT_EXT.has(path.extname(f)));
const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/');
const read = (f) => fs.readFileSync(f, 'utf8');

test('the project has files to check', () => {
  assert.ok(files.length > 25, `only ${files.length} text files found`);
});

test('the dashboard code makes no network request and loads nothing from outside', () => {
  const codeFiles = files.filter((f) => /^(src|index\.html)/.test(rel(f)) && !rel(f).endsWith('data.generated.js') && !rel(f).endsWith('.css'));
  assert.ok(codeFiles.length >= 14);
  codeFiles.forEach((f) => {
    const code = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const hit = code.match(/\bfetch\s*\(|XMLHttpRequest|\bWebSocket\b|\bEventSource\b|sendBeacon|\bimport\s*\(|\bimportScripts\b|https?:\/\//);
    assert.equal(hit, null, `${rel(f)} contains ${hit && hit[0]}`);
  });
  const css = read(path.join(ROOT, 'src', 'styles.css'));
  assert.equal(/@import|url\(/.test(css), false, 'the CSS imports or loads nothing');
  assert.equal(/@font-face/.test(css), false, 'no web fonts');
  const html = read(path.join(ROOT, 'index.html'));
  const refs = [...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map((m) => m[1]);
  refs.forEach((r) => assert.equal(/^[a-z]+:/i.test(r), false, `index.html refers to ${r}`));
});

test('the report files and the readme exist and are not empty', () => {
  ['README.md', 'reports/accessibility.md', 'reports/validation.md', 'reports/findings.md'].forEach((name) => {
    const p = path.join(ROOT, name);
    assert.ok(fs.existsSync(p), `${name} is missing`);
    assert.ok(fs.statSync(p).size > 800, `${name} is too short`);
  });
});
