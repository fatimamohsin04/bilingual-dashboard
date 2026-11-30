/* Writes reports/findings.md. Every number comes from data/tourism.csv through
   the same code the dashboard uses (src/spec.js and src/stats.js); the prose
   around the numbers is written here. Run: node scripts/write-findings.js
   The output has no dates, so a second run writes the same bytes. */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
require('../src/data.generated.js');
const { buildSpec } = require('../src/spec.js');
const { makeFormatter } = require('../src/format.js');
const stats = require('../src/stats.js');

const ROOT = path.resolve(__dirname, '..');
const data = globalThis.BD.data;
const en = buildSpec(data, 'en', 'latn');
const fmt = makeFormatter('en', 'latn');
const rows = data.rows;
const q = (i) => fmt.quarter(rows[i].quarter);

/* quarters in which apartments were fuller than hotels */
const apartmentsAhead = rows
  .map((r, i) => ({ i, gap: stats.difference(r.hotel_occupancy_pct, r.apartment_occupancy_pct) }))
  .filter((x) => x.gap > 0);
const saudiCounts = rows.map((r) => fmt.integer(r.saudi_employees));
const saudiLowest = stats.extremes(rows.map((r) => r.saudi_employees)).minIndex;
const nonSaudiSteps = rows.slice(1).map((r, i) => r.non_saudi_employees - rows[i].non_saudi_employees);
const roundedShareA = fmt.percent(rows[0].saudi_share_pct, 1);
const roundedShareB = fmt.percent(rows[rows.length - 1].saudi_share_pct, 1);
const roundedGap = stats.difference(Number(roundedShareA.replace('%', '')), Number(roundedShareB.replace('%', '')), 1);
const exactGap = rows[rows.length - 1].saudi_share_pct - rows[0].saudi_share_pct;

const occAll = rows.flatMap((r) => [r.hotel_occupancy_pct, r.apartment_occupancy_pct]);
const occMin = Math.min(...occAll);
const occMax = Math.max(...occAll);

const lines = [];
lines.push('# Findings');
lines.push('');
lines.push('Written by `node scripts/write-findings.js`. The numbers are read from `data/tourism.csv` by the same code the dashboard uses. The statistics are historical and official national aggregates; nothing here is a forecast or a cause. See the limits at the end.');
lines.push('');
lines.push('## What the figures show');
lines.push('');
lines.push('Change from ' + en.keyFiguresTitle.replace(/^Change from /, '') + ' (first and last quarter only):');
lines.push('');
en.keyFigures.forEach((kf) => {
  lines.push('- ' + kf.label + ': ' + kf.headline + ' (' + kf.detail + ')' + (kf.extra ? ', ' + kf.extra : '') + '.');
});
lines.push('');
en.charts.forEach((chart) => {
  lines.push('### ' + chart.title);
  lines.push('');
  lines.push(chart.summary);
  lines.push('');
});

lines.push('## What I noticed in the numbers');
lines.push('');
lines.push(
  '- ' +
    (apartmentsAhead.length === 0
      ? 'Hotels were at least as full as apartments in every quarter'
      : (apartmentsAhead.length === 1 ? 'Apartments were fuller than hotels in one quarter only: ' : 'Apartments were fuller than hotels in ' + fmt.integer(apartmentsAhead.length) + ' quarters: ') +
        apartmentsAhead.map((a) => q(a.i) + ', by ' + fmt.decimal(a.gap, 1) + ' percentage points').join('; ') +
        '. In the other quarters hotels were at least as full') +
    '.'
);
const afterLowest = rows.slice(saudiLowest).map((r) => r.saudi_employees);
const risesAfterLowest = afterLowest.length > 1 && stats.trendShape(afterLowest) === 'rising';
lines.push(
  '- The Saudi employee count was lowest in ' + q(saudiLowest) + ' (' + fmt.integer(rows[saudiLowest].saudi_employees) + '). ' +
    (risesAfterLowest && rows[rows.length - 1].saudi_employees < rows[0].saudi_employees
      ? 'It rose in each later quarter but stayed below its ' + q(0) + ' level. '
      : '') +
    'Counts by quarter: ' + saudiCounts.join(', ') + '.'
);
const saudiPctSteps = rows.slice(1).map((r, i) => stats.percentChange(rows[i].saudi_employees, r.saudi_employees));
const nonSaudiPctSteps = rows.slice(1).map((r, i) => stats.percentChange(rows[i].non_saudi_employees, r.non_saudi_employees));
const saudiSlowerEveryStep = saudiPctSteps.every((s, i) => s < nonSaudiPctSteps[i]);
lines.push(
  '- ' +
    (saudiSlowerEveryStep
      ? 'The Saudi share fell in every step because, in percent, the Saudi count grew more slowly than the non-Saudi count or fell faster. '
      : 'The Saudi share did not fall for the same reason in every step. ') +
    'Quarter-to-quarter change in percent, Saudi: ' + saudiPctSteps.map((s) => fmt.signedPercent(s, 1)).join(', ') + '; non-Saudi: ' + nonSaudiPctSteps.map((s) => fmt.signedPercent(s, 1)).join(', ') + '. This is arithmetic on the published counts and says nothing about why they moved.'
);
lines.push('- The share change needs care with rounding. With one decimal the two ends read ' + roundedShareA + ' and ' + roundedShareB + ', which differ by ' + fmt.decimal(Math.abs(roundedGap), 1) + ' points, but the exact change is ' + fmt.decimal(Math.abs(exactGap), 2) + ' points. The dashboard shows the share with two decimals, so the change a reader works out from the printed ends (' + fmt.decimal(Math.abs(stats.difference(Number(fmt.percent(rows[0].saudi_share_pct, 2).replace('%', '')), Number(fmt.percent(rows[rows.length - 1].saudi_share_pct, 2).replace('%', '')), 2)), 2) + ') equals the printed change. A test checks this.');
lines.push('- Occupancy changes are in percentage points, employee changes are in percent. A move from 40% to 50% occupancy is 10 percentage points and 25 percent; the dashboard never uses the second form for occupancy.');
lines.push('- The first and last quarter hide the middle. Hotel occupancy ends ' + fmt.decimal(stats.percentagePointChange(rows[0].hotel_occupancy_pct, rows[rows.length - 1].hotel_occupancy_pct), 1) + ' points up, but it fell to ' + fmt.percent(rows[2].hotel_occupancy_pct, 1) + ' in ' + q(2) + ' on the way. The key-figure card says it compares only two quarters for that reason.');
lines.push('');

lines.push('## Why each chart is the type it is');
lines.push('');
lines.push('| Question | Chart | Why this and not another |');
lines.push('| --- | --- | --- |');
lines.push('| ' + en.charts[0].question + ' | Line chart, two lines | Five quarters in order, two series to compare, and the interest is the movement between quarters. A line shows slope; bars would hide the crossing in ' + q(2) + '. The vertical axis starts at ' + fmt.percent(en.charts[0].scale.min, 0) + ' and the chart says so, because a zero-based axis would squeeze the values, which run from ' + fmt.percent(occMin, 1) + ' to ' + fmt.percent(occMax, 1) + ', into ' + fmt.percent(occMax - occMin, 0) + ' of the height. |');
lines.push('| ' + en.charts[1].question + ' | Line chart, two lines, zero-based axis | The same shape of question as occupancy, so the same chart, so a reader learns one pattern. Nights are a count with a natural zero, so this axis starts at zero. |');
lines.push('| ' + en.charts[2].question + ' | Horizontal stacked bars | The total and its two parts both matter, and the quarters are few. Stacked bars start at zero, so lengths compare honestly. The Saudi part sits at the start edge, where its length can be compared across quarters. Time runs down the page, which leaves room for labels on a phone. |');
lines.push('| ' + en.charts[3].question + ' | Horizontal 100 percent bars | A share of a whole, repeated for five quarters. A pie shows one whole; five pies cannot be compared by angle. Bars on one 0 to 100 scale can. |');
lines.push('| ' + en.charts[4].question + ' | Horizontal diverging bars | Three groups, one signed change each. Bars on a common zero line show both direction and size. They are labelled with the sign as well, because direction must not depend on position alone. |');
lines.push('');
lines.push('I did not use a pie chart. The only share question here is the Saudi share over time, and bars answer that better.');
lines.push('');

lines.push('## The direction of time in the Arabic page');
lines.push('');
lines.push('In the Arabic page the first quarter is on the right and the latest on the left, the value axis sits on the right, and horizontal bars start at the right edge. Arrow keys follow the picture: ArrowLeft goes to the next quarter.');
lines.push('');
lines.push('Why: Arabic readers scan a line from the right, so the start of the series belongs where reading starts. A time axis that ran left to right under right-to-left text would make the picture read against the sentence above it. The numbers themselves keep their own direction, because digits run left to right inside Arabic text in either digit style.');
lines.push('');
lines.push('This is a design decision and not a tested fact. Charts in Arabic publications are not all drawn this way, and I did not ask any Arabic reader which they expect. The decision is one constant in how the chart code converts positions (`px` in `src/charts.js`), and `tests/charts.test.js` checks both directions, so reversing it later is a small change.');
lines.push('');

lines.push('## Source and limits');
lines.push('');
lines.push('Source: ' + data.source.publisher + ', "' + data.source.title + '". Retrieved ' + fmt.date(data.source.retrieved) + '. ' + data.source.retrieval_note);
lines.push('');
lines.push('Scope: ' + data.source.scope + ' Method: ' + data.source.method);
lines.push('');
lines.push('The limits, copied from the notes of the tourism analysis project (`data/reference/` and `data/DICTIONARY.md`):');
lines.push('');
en.source.limits.forEach((l) => lines.push('- ' + l));
lines.push('');
lines.push('Two things about the source that I want to repeat in plain words. The values were transcribed by hand from a mirror of the publication, not from the publisher\'s own file, because the official endpoint timed out when that project was built. And this project does not claim to hold the latest release.');
lines.push('');

lines.push('## What this project is not');
lines.push('');
lines.push('- The Arabic text was written for this project. A fluent Arabic reader has not reviewed it. Terms such as the name for serviced apartments, the "Western" and "Arabic" digit names and the percentage-point wording are my choices.');
lines.push('- No screen reader was used and no person tested the dashboard. The accessibility record lists what was measured by script.');
lines.push('- It uses five quarters of one national series. It says nothing about a city, a facility or a job vacancy.');
lines.push('');
fs.writeFileSync(path.join(ROOT, 'reports', 'findings.md'), lines.join('\n') + '\n', 'utf8');
console.log('wrote reports/findings.md (' + lines.length + ' lines)');
