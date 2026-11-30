/* Reads the colour tokens out of src/styles.css and measures every pair.
   Shared by tests/contrast.test.js and scripts/a11y-record.js. */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const contrast = require('../src/contrast.js');
const { PAIRS } = require('../src/a11y-pairs.js');

const ROOT = path.resolve(__dirname, '..');
const CSS_PATH = path.join(ROOT, 'src', 'styles.css');

function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

/* From the first '{' at or after `from`, return the text between that brace and
   its matching '}', and the index just after the closing brace. */
function readBlock(css, from) {
  const open = css.indexOf('{', from);
  if (open < 0) throw new Error('No block found after index ' + from);
  let depth = 0;
  for (let i = open; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) return { body: css.slice(open + 1, i), start: open, end: i + 1 };
    }
  }
  throw new Error('Unbalanced braces');
}

function tokensOf(body) {
  const tokens = {};
  const pattern = /(--[\w-]+)\s*:\s*([^;]+);/g;
  let match;
  while ((match = pattern.exec(body)) !== null) tokens[match[1]] = match[2].trim();
  return tokens;
}

/* Finds the four token blocks (light, dark by system setting, dark by choice,
   print) and also returns the CSS that is left once every token declaration
   is removed, so a test can look for colours written anywhere else. */
function readTokenBlocks(cssText) {
  const css = stripComments(cssText);
  const found = {};

  const light = /(^|\n):root\s*\{/.exec(css);
  if (!light) throw new Error('Light token block (:root) not found');
  found.light = tokensOf(readBlock(css, light.index).body);

  const darkMedia = /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{/.exec(css);
  if (!darkMedia) throw new Error('Dark media query not found');
  const darkOuter = readBlock(css, darkMedia.index);
  const innerSelector = /:root:not\(\[data-theme=['"]light['"]\]\)\s*\{/.exec(darkOuter.body);
  if (!innerSelector) throw new Error('Dark (system) token block not found');
  found.darkSystem = tokensOf(readBlock(darkOuter.body, innerSelector.index).body);

  const darkAttr = /:root\[data-theme=['"]dark['"]\]\s*\{/.exec(css);
  if (!darkAttr) throw new Error('Dark (chosen) token block not found');
  found.darkChosen = tokensOf(readBlock(css, darkAttr.index).body);

  const printMedia = /@media\s+print\s*\{/.exec(css);
  if (!printMedia) throw new Error('Print media query not found');
  const printOuter = readBlock(css, printMedia.index);
  const printInner = /:root:root\s*,\s*:root\[data-theme=['"]dark['"]\]\s*\{/.exec(printOuter.body);
  if (!printInner) throw new Error('Print token block not found');
  found.print = tokensOf(readBlock(printOuter.body, printInner.index).body);

  const restCss = css.replace(/--[\w-]+\s*:\s*[^;]+;/g, '');
  return { tokens: found, restCss: restCss };
}

function measure(tokens, theme) {
  return PAIRS.map((pair) => {
    const fg = tokens[pair.fg];
    const bg = tokens[pair.bg];
    if (!fg || !bg) throw new Error('Pair ' + pair.id + ' uses a token that is not defined in the ' + theme + ' theme');
    const value = contrast.ratio(fg, bg);
    const needed = pair.kind === 'text' ? contrast.THRESHOLDS.text : pair.kind === 'graphic' ? contrast.THRESHOLDS.graphic : null;
    return {
      id: pair.id,
      kind: pair.kind,
      use: pair.use,
      fg: pair.fg,
      bg: pair.bg,
      fgColour: fg,
      bgColour: bg,
      ratio: value,
      shown: contrast.display(value),
      needed: needed,
      pass: needed === null ? null : value >= needed
    };
  });
}

function loadCss() {
  return fs.readFileSync(CSS_PATH, 'utf8');
}

module.exports = { ROOT, CSS_PATH, stripComments, readBlock, tokensOf, readTokenBlocks, measure, loadCss };
