/* Measures every colour pair in the light, dark and print themes from the
   tokens in src/styles.css as they are right now.
   Run: node scripts/contrast-snapshot.js <output.json>
   The output holds no dates, so the same CSS gives the same bytes. */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { readTokenBlocks, measure, loadCss } = require('./css-tokens.js');

function snapshot() {
  const { tokens } = readTokenBlocks(loadCss());
  return {
    tokens: { light: tokens.light, dark: tokens.darkChosen, print: tokens.print },
    themes: {
      light: measure(tokens.light, 'light'),
      dark: measure(tokens.darkChosen, 'dark'),
      print: measure(tokens.print, 'print')
    }
  };
}

function summary(snap) {
  const out = {};
  Object.keys(snap.themes).forEach((theme) => {
    const gated = snap.themes[theme].filter((p) => p.pass !== null);
    out[theme] = {
      pairs: snap.themes[theme].length,
      checked: gated.length,
      passed: gated.filter((p) => p.pass).length,
      failed: gated.filter((p) => !p.pass).map((p) => p.id + ' ' + p.shown + ' (needs ' + p.needed + ')')
    };
  });
  return out;
}

if (require.main === module) {
  const target = process.argv[2];
  if (!target) {
    console.error('usage: node scripts/contrast-snapshot.js <output.json>');
    process.exit(2);
  }
  const snap = snapshot();
  fs.mkdirSync(path.dirname(path.resolve(target)), { recursive: true });
  fs.writeFileSync(target, JSON.stringify(snap, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(summary(snap), null, 2));
}

module.exports = { snapshot, summary };
