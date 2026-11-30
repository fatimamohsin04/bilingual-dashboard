/* Breaks a COPY of this project in specific ways and runs the test suite on
   each broken copy. A test suite that stays green on a broken copy is not
   checking that thing. The real files are never changed: every mutation is
   made in a fresh copy in the temp folder, which is deleted afterwards.
   Run: node scripts/mutation-check.js
   Writes reports/mutation-check.json (no dates; same results, same bytes). */
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');

const MUTANTS = [
  { id: 'M01', file: 'src/stats.js', find: 'return roundTo(to - from, places);', replace: 'return to - from;', what: 'percentage-point change keeps the binary noise (63.0 - 60.9 = 2.1000000000000014)' },
  { id: 'M02', file: 'src/stats.js', find: 'return ((to - from) / from) * 100;', replace: 'return ((to - from) / to) * 100;', what: 'percent change divides by the end value instead of the start value' },
  { id: 'M03', file: 'src/charts.js', find: "data-value=\"' + v + '\"'", replace: "data-value=\"' + (v + 0.1) + '\"'", what: 'a line-chart point carries a value that is 0.1 off the source figure' },
  { id: 'M04', file: 'src/charts.js', find: "'<desc id=\"' + spec.id + '-desc\">' + esc(spec.desc) + '</desc>' +", replace: "'' +", what: 'the chart SVG has no description' },
  { id: 'M05', file: 'src/charts.js', find: 'return rtl ? width - lx : lx;', replace: 'return lx;', what: 'charts are not mirrored in right-to-left pages' },
  { id: 'M06', file: 'src/charts.js', find: 'cy + 21, ', replace: 'cy - 12, ', what: 'both line labels sit above their points, so labels collide where the lines meet' },
  { id: 'M07', file: 'src/charts.js', find: 'var HIT_RADIUS = 22;', replace: 'var HIT_RADIUS = 8;', what: 'chart point hit areas shrink below 24 px' },
  { id: 'M08', file: 'src/format.js', find: "var locale = baseLocale(lang) + '-u-nu-' + digits;", replace: "var locale = baseLocale(lang) + '-u-nu-latn';", what: 'the digit style switch no longer changes numbers' },
  { id: 'M09', file: 'src/format.js', find: "var dateLocale = baseLocale(lang) + '-u-ca-gregory-nu-' + digits;", replace: "var dateLocale = baseLocale(lang) + '-u-nu-' + digits;", what: 'dates use the default calendar, which is Hijri for ar-SA' },
  { id: 'M10', file: 'src/format.js', find: 'return numberFormat({ useGrouping: false, maximumFractionDigits: 0 }).format(needNumber(n));', replace: 'return numberFormat({ maximumFractionDigits: 0 }).format(needNumber(n));', what: 'years are grouped (2,024)' },
  { id: 'M11', file: 'src/styles.css', find: '--muted: #566676;', replace: '--muted: #9aa7b2;', what: 'secondary text colour is too light in the light theme', all: true },
  { id: 'M12', file: 'src/styles.css', find: '--s2: #c76a0a;', replace: '--s2: #e08a1e;', what: 'second series colour goes back to a value below 3:1', all: true },
  { id: 'M13', file: 'src/styles.css', find: 'margin-inline: auto;', replace: 'margin-left: auto;', what: 'a physical margin property replaces a logical one' },
  { id: 'M14', file: 'src/i18n.js', find: "'about.title': 'عن هذا المشروع',", replace: '', what: 'an Arabic text is missing' },
  { id: 'M15', file: 'src/keys.js', find: 'if (action === \'inline-next\') point = Math.min(point + 1, nav.points - 1);', replace: "if (action === 'inline-next') point = (point + 1) % nav.points;", what: 'arrow keys wrap around at the end of a line' },
  { id: 'M16', file: 'src/spec.js', find: 'var SHARE_DIGITS = 2;', replace: 'var SHARE_DIGITS = 1;', what: 'the Saudi share is shown with one decimal, so the printed change differs from the difference of the printed ends' },
  { id: 'M17', file: 'src/sections.js', find: ' aria-live="polite" aria-atomic="true"', replace: '', what: 'the status line is no longer a live region' },
  { id: 'M18', file: 'src/data.generated.js', find: '"hotel_occupancy_pct": 60.9', replace: '"hotel_occupancy_pct": 61.9', what: 'a figure on the page differs from the CSV' },
  { id: 'M19', file: 'data/tourism.csv', find: '2024-Q1,60.9,', replace: '2024-Q1,61.9,', what: 'the CSV is edited without rebuilding the page data' },
  { id: 'M20', file: 'src/sections.js', find: "'<th scope=\"col\">' + esc(text) + '</th>'", replace: "'<th>' + esc(text) + '</th>'", what: 'table column headers lose their scope' }
];

function copyProject(target) {
  fs.cpSync(ROOT, target, {
    recursive: true,
    filter: (source) => {
      const rel = path.relative(ROOT, source).split(path.sep).join('/');
      return !(rel.startsWith('.git') || rel.startsWith('node_modules') || rel.startsWith('reports/images'));
    }
  });
}

function runTests(cwd) {
  const result = spawnSync(process.execPath, ['--test'], { cwd, encoding: 'utf8', timeout: 180000 });
  const text = (result.stdout || '') + (result.stderr || '');
  const pass = Number((/^# pass (\d+)/m.exec(text) || [])[1]);
  const fail = Number((/^# fail (\d+)/m.exec(text) || [])[1]);
  const names = [...text.matchAll(/^not ok \d+ - (.*)$/gm)].map((m) => m[1]);
  return { status: result.status, pass, fail, names };
}

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'bd-mutants-'));
const results = [];
try {
  const baseline = path.join(work, 'baseline');
  copyProject(baseline);
  const base = runTests(baseline);
  console.log('baseline copy: exit ' + base.status + ', ' + base.pass + ' pass, ' + base.fail + ' fail');
  if (base.status !== 0) throw new Error('The unmodified copy does not pass, so the mutation results would mean nothing.');
  for (const m of MUTANTS) {
    const dir = path.join(work, m.id);
    copyProject(dir);
    const file = path.join(dir, ...m.file.split('/'));
    const original = fs.readFileSync(file, 'utf8');
    if (!original.includes(m.find)) {
      results.push({ id: m.id, file: m.file, what: m.what, applied: false, killed: null, failedTests: 0, firstFailure: 'the text to change was not found' });
      console.log(m.id + ' NOT APPLIED (' + m.file + ')');
      continue;
    }
    const changed = m.all ? original.split(m.find).join(m.replace) : original.replace(m.find, () => m.replace);
    fs.writeFileSync(file, changed, 'utf8');
    const r = runTests(dir);
    const killed = r.status !== 0 && r.fail > 0;
    results.push({ id: m.id, file: m.file, what: m.what, applied: true, killed: killed, failedTests: r.fail, firstFailure: r.names[0] || '' });
    console.log(m.id + (killed ? ' killed ' : ' SURVIVED ') + '(' + r.fail + ' failing tests) ' + m.what);
  }
} finally {
  fs.rmSync(work, { recursive: true, force: true });
}

const applied = results.filter((r) => r.applied);
const summary = { mutants: results.length, applied: applied.length, killed: applied.filter((r) => r.killed).length, survived: applied.filter((r) => !r.killed).map((r) => r.id), notApplied: results.filter((r) => !r.applied).map((r) => r.id) };
fs.writeFileSync(path.join(ROOT, 'reports', 'mutation-check.json'), JSON.stringify({ summary, results }, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(summary));
process.exit(summary.survived.length || summary.notApplied.length ? 1 : 0);
