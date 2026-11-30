# An accessible bilingual dashboard for official tourism statistics

I built this dashboard to show one small set of official Saudi tourism statistics in a form that a keyboard user, a screen reader user and a reader of Arabic can all use. It is plain HTML, CSS and JavaScript with no build step, no network request, no web font and no package. The charts are SVG drawn by my own code in `src/charts.js`, which is about 360 lines.

The numbers are the ones from my tourism analysis project (`saudi-tourism-analysis`): national quarterly figures for hotel and apartment occupancy, average length of stay and employees. My earlier dashboards for them were English-only static pages. This one adds a language switch that mirrors the whole layout, a digit-style switch, a table behind every chart, arrow-key navigation inside the charts, light and dark themes, a print style and an accessibility record that is computed from the code.

![English, wide, light theme](reports/images/en-light-wide.png)

## Open it

Open `index.html` in a browser. It works from the folder; no server is needed. The page makes no request except to its own files.

The address can set the starting state: `index.html?lang=ar&digits=arab&theme=dark`. Without it the page uses the saved choice, then the browser language. `lang` is `en` or `ar`, `digits` is `latn` (0123) or `arab` (٠١٢٣), `theme` is `auto`, `light` or `dark`.

## Commands

Run them from this folder. Each one exits 0 when it succeeds. Node.js 22 or later runs everything except the optional Python script and the browser check, which also needs Microsoft Edge.

```sh
node scripts/build-data.js        # data/tourism.csv + data/sources.json -> src/data.generated.js
node --test                       # all tests, no packages
python tests/known_answers.py     # optional: recomputes tests/known-answers.json in Python 3
node scripts/write-findings.js    # writes reports/findings.md from the data
node scripts/browser-check.js     # drives headless Microsoft Edge, writes reports/browser-check.json and reports/images/*.png
node scripts/a11y-record.js       # writes reports/accessibility.md and reports/a11y-contrast.json
node scripts/mutation-check.js    # breaks a copy of the project 20 ways and checks that the tests notice
```

`scripts/browser-check.js` talks to the Edge it starts through a debugging socket on this computer. If Edge is installed somewhere unusual, set `EDGE_PATH` to `msedge.exe`. Every generator writes the same bytes when it is run twice.

## What is on the page

- Key figures that compare the first and the last quarter, each with an arrow, a word and a sign so that direction does not rest on colour.
- Five charts: room occupancy and average length of stay (line charts), employees by Saudi and non-Saudi (stacked bars), the Saudi share (100 percent bars) and the change in employees (diverging bars). Each has a title and a description inside the SVG, a summary written from the numbers, a legend, a status line that announces the focused value, and a "Show as table" button.
- The source and the limits of the data, then a keyboard card whose rows come from the same table the key handler uses.

## How each requirement was met

| Requirement | Where |
| --- | --- |
| Title and description inside every SVG | `src/charts.js` (`svgOpen`), checked in `tests/charts.test.js` |
| Table fallback | `src/sections.js` (`tableHtml`) and the button in `chartSectionHtml` |
| Arrow keys, roving tab stop, live status | `src/keys.js`, `src/app.js`, status line `aria-live="polite"` |
| Colour is never the only carrier | dash and marker shape on lines, solid / hatch / dots on bars, labels on marks |
| Text summary from the real numbers | `src/spec.js` (templates in `src/i18n.js`) |
| English and Arabic, `dir` switch, logical CSS | `src/i18n.js`, `src/app.js`, `src/styles.css` (a test rejects physical left/right) |
| Digit style, number and date formats | `src/format.js`, all through `Intl` with the Gregorian calendar |
| Responsive, print, themes, reduced motion, focus | `src/styles.css`, measured in `scripts/browser-check.js` |
| Accessibility record | `scripts/a11y-record.js` writes `reports/accessibility.md` |
| Tests | `tests/*.test.js`, run with `node --test` |
| Screenshots | `reports/images/`, taken by `scripts/browser-check.js` |

## Decisions

**Chart types.** Line charts for the two measures that run through time and have two series to compare. Stacked bars for employees because the total and its two parts both matter. 100 percent bars for the Saudi share, because a share of a whole across five quarters is easier to compare as bars on one scale than as five pies. Diverging bars for the change, because the sign matters as much as the size. There is no pie chart. `reports/findings.md` gives the reason for each.

**Direction of time in Arabic.** In the Arabic page the first quarter is on the right and the latest on the left, the value axis is on the right, bars start at the right edge, and ArrowLeft moves to the next quarter. I chose this so that the picture reads in the same direction as the sentences around it. It is a decision and not a tested fact: I did not ask an Arabic reader what they expect. It is one place in `src/charts.js` (`px`), and the tests check both directions.

**The axis of the occupancy chart starts at 45 percent, not at zero,** and the chart says so under the drawing. Lines show change; a zero-based axis would squeeze the values into a sixth of the height. The stay chart and all bar charts start at zero.

**Percentage points and percent.** Occupancy changes are in percentage points. Employee changes are in percent. The Saudi share is shown with two decimals so that the change a reader works out from the two printed ends equals the printed change; with one decimal it would not.

**Digits.** Western digits (0123) are the default in both languages and the digit switch changes every number, including dates and quarter labels. I chose the default because I believe it is common on Saudi websites, but I have not checked that.

**Narrow screens.** When a number does not fit inside its bar segment, it is left off the drawing. It stays in the table, in the status line and in the name of the point.

## The data

`data/tourism.csv`, `data/sources.json` and `data/DICTIONARY.md` are copies of the files in `saudi-tourism-analysis`, unchanged. `data/CHECKSUMS.sha256` records their SHA-256 and a test compares the copies with the originals when that folder is next to this one. `data/reference/` holds the outputs of that project's Python run, which the tests use as an independent check, and its findings note, from which most of the limits on the page are copied.

The source is the General Authority for Statistics (GASTAT), Tourism Establishments Statistics, Q1 2025, retrieved 14 October 2026. The values were transcribed by hand. The official endpoint timed out, so they were checked against a mirror of the publication, and the mirror is not the publisher. The figures are historical. They are not a forecast and they are not the latest release. The limits are listed on the page and in `reports/findings.md`.

## What I did not do

- The Arabic text was written for this project. A fluent Arabic reader has not reviewed it. The names for serviced apartments and for the two digit styles, and the wording of percentage points, are my choices.
- No screen reader was used. The accessibility record uses the browser's accessibility tree, which is not the same thing.
- No person has used the dashboard. There are no user-testing results.
- An automated accessibility checker was not run. None is installed on this computer, and I did not install one.
- Only Microsoft Edge was used. Forced-colors mode was not tried.
- The dashboard is not connected to Power BI, Tableau or any live source.

## Files

```
index.html                     page shell
src/
  stats.js                     percentage points, percent change, share, axis ticks
  csv.js, data.js              CSV reader and the data checks
  data.generated.js            figures for the page (written by scripts/build-data.js)
  format.js, i18n.js           Intl formatting; English and Arabic text
  keys.js, prefs.js            keyboard map; language, digits and theme choices
  spec.js                      titles, summaries, labels, table cells and scales from the data
  charts.js, sections.js       SVG and HTML as text
  contrast.js, a11y-pairs.js   contrast formula; every colour pair that is measured
  boot.js, app.js              the only files that touch the page
  styles.css                   colours defined once, four blocks: light, dark (system), dark (chosen), print
data/                          copied source files, checksums, reference outputs
tests/                         node --test files, helpers, Python known answers
scripts/                       generators, browser check, mutation check
reports/                       accessibility.md, findings.md, validation.md, JSON records, images/
```
