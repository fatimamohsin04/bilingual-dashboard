'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('./helpers.js');
const contrast = require('../src/contrast.js');
const { PAIRS } = require('../src/a11y-pairs.js');
const { readTokenBlocks, measure, loadCss } = require('../scripts/css-tokens.js');

const known = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'known-answers.json'), 'utf8')).contrast;
const { tokens, restCss } = readTokenBlocks(loadCss());

function close(actual, expectedText) {
  assert.ok(Math.abs(actual - Number(expectedText)) < 0.0001, `got ${actual}, expected ${expectedText}`);
}

test('the contrast formula gives the known answers computed in Python', () => {
  close(contrast.ratio('#000000', '#ffffff'), known.blackOnWhite);
  close(contrast.ratio('#ffffff', '#ffffff'), known.whiteOnWhite);
  close(contrast.ratio('#767676', '#ffffff'), known.grey767676OnWhite);
  close(contrast.ratio('#777777', '#ffffff'), known.grey777777OnWhite);
  close(contrast.ratio('#f00', '#fff'), known.shortHexF00OnWhite);
});

test('the ratio is symmetric, and 4.47 is never shown as 4.5', () => {
  assert.equal(contrast.ratio('#123456', '#fedcba'), contrast.ratio('#fedcba', '#123456'));
  assert.equal(contrast.display(4.4999), '4.49');
  assert.equal(contrast.display(4.5), '4.50');
  assert.equal(contrast.display(21), '21.00');
});

test('bad colours are refused', () => {
  assert.throws(() => contrast.parseHex('red'), RangeError);
  assert.throws(() => contrast.parseHex('#12345'), RangeError);
  assert.throws(() => contrast.parseHex('rgb(1,2,3)'), RangeError);
});

test('the check can fail: a pair that is too weak is reported as failing', () => {
  const weak = Object.assign({}, tokens.light, { '--muted': '#aaaaaa' });
  const result = measure(weak, 'light').find((p) => p.id === 'muted-on-surface');
  assert.equal(result.pass, false);
  assert.equal(result.needed, 4.5);
  const strong = measure(tokens.light, 'light').find((p) => p.id === 'muted-on-surface');
  assert.equal(strong.pass, true);
});

test('the four token blocks define the same tokens', () => {
  const names = (block) => Object.keys(block).sort();
  assert.deepEqual(names(tokens.darkSystem), names(tokens.light));
  assert.deepEqual(names(tokens.darkChosen), names(tokens.light));
  assert.deepEqual(names(tokens.print), names(tokens.light));
  assert.ok(names(tokens.light).length >= 15);
});

test('the two dark blocks are identical, and the print block equals the light block', () => {
  assert.deepEqual(tokens.darkSystem, tokens.darkChosen);
  assert.deepEqual(tokens.print, tokens.light);
});

test('every token is a plain six-digit or three-digit hex colour', () => {
  ['light', 'darkChosen'].forEach((name) => {
    Object.entries(tokens[name]).forEach(([token, value]) => {
      assert.match(value, /^#[0-9a-f]{6}$/i, `${name} ${token}`);
    });
  });
});

test('every colour token is used in at least one measured pair', () => {
  const used = new Set();
  PAIRS.forEach((p) => {
    used.add(p.fg);
    used.add(p.bg);
  });
  Object.keys(tokens.light).forEach((token) => {
    assert.ok(used.has(token), `${token} is defined but no pair measures it`);
  });
  PAIRS.forEach((p) => {
    assert.ok(tokens.light[p.fg] && tokens.light[p.bg], `${p.id} names a token that does not exist`);
  });
  assert.equal(new Set(PAIRS.map((p) => p.id)).size, PAIRS.length, 'pair ids are unique');
});

['light', 'darkChosen', 'print'].forEach((name) => {
  test(`every text pair reaches 4.5:1 and every graphic pair 3:1 in the ${name} theme`, () => {
    const results = measure(tokens[name], name);
    const gated = results.filter((r) => r.pass !== null);
    assert.ok(gated.length >= 15, 'too few pairs are being checked');
    const failures = gated.filter((r) => !r.pass).map((r) => `${r.id} ${r.shown} < ${r.needed}`);
    assert.deepEqual(failures, []);
    assert.ok(results.filter((r) => r.kind === 'text').length >= 7);
    assert.ok(results.filter((r) => r.kind === 'graphic').length >= 8);
  });
});

test('the colours are written once: no colour literal outside the token blocks, in the CSS or in the scripts', () => {
  const literal = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|(?<![\w-])(?:white|black|red|green|blue|gray|grey|orange|yellow|purple|pink|silver|navy|teal)(?![\w-])/;
  const cssHit = restCss.match(literal);
  assert.equal(cssHit, null, 'CSS outside the token blocks: ' + (cssHit && cssHit[0]));
  fs.readdirSync(path.join(ROOT, 'src'))
    .filter((f) => f.endsWith('.js') && !['contrast.js', 'a11y-pairs.js', 'data.generated.js'].includes(f))
    .forEach((f) => {
      const code = fs.readFileSync(path.join(ROOT, 'src', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      const hit = code.match(/['"`]#[0-9a-fA-F]{3,8}['"`]|\brgba?\(|\bhsla?\(/);
      assert.equal(hit, null, `${f} writes a colour: ${hit && hit[0]}`);
    });
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.equal(/#[0-9a-fA-F]{6}\b|style="/.test(html), false, 'index.html has no colour or inline style');
});

test('the page declares both colour schemes and a reduced-motion rule', () => {
  const css = loadCss();
  assert.match(css, /@media \(prefers-color-scheme: dark\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /@media print/);
  assert.match(css, /:focus-visible/);
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(html, /<meta name="color-scheme" content="light dark"/);
});

test('the colours use logical properties: no physical left/right margins, padding or floats in the CSS', () => {
  const css = loadCss().replace(/\/\*[\s\S]*?\*\//g, '');
  const physical = css.match(/\b(margin|padding)-(left|right)\b|\bborder-(left|right)\b|\b(left|right):|float:\s*(left|right)|text-align:\s*(left|right)/g);
  assert.equal(physical, null, 'physical direction used in CSS: ' + (physical && physical.join(', ')));
});
