# Validation

This is what I ran, with the results, and what I did not run. Every number below was copied from the output of the command named next to it. The statistics are historical and official; this file is about the dashboard, not about tourism.

## Commands and results

Run from the project folder, Windows 11, Node 22.17.0, Python 3.13, Microsoft Edge 158.0.4370.45.

| Command | Exit code | Result |
| --- | --- | --- |
| `node scripts/build-data.js` | 0 | wrote `src/data.generated.js`; run twice, same bytes |
| `node --test` | 0 | 307 tests, 307 pass, 0 fail, 0 skipped |
| `python tests/known_answers.py` | 0 | wrote `tests/known-answers.json`; run twice, same bytes |
| `node scripts/write-findings.js` | 0 | wrote `reports/findings.md`; run twice, same bytes |
| `node scripts/browser-check.js` | 0 | 36 of 36 browser checks passed; run twice, same `browser-check.json` and the same 12 image files byte for byte |
| `node scripts/a11y-record.js` | 0 | wrote `reports/accessibility.md` and `reports/a11y-contrast.json`; run twice, same bytes |
| `node scripts/mutation-check.js` | 0 | 20 of 20 broken copies were caught; run twice, same `mutation-check.json` |

The 307 tests by file: `charts.test.js` 217, `data.test.js` 21, `contrast.test.js` 14, `keys-prefs.test.js` 13, `i18n.test.js` 12, `format.test.js` 17, `stats.test.js` 10, `offline.test.js` 3.

"Same bytes" was compared with SHA-256 of the output files after two runs. My first attempt at this comparison printed True for every file because the hash helper had the same name as a built-in PowerShell alias and returned nothing; empty equals empty. I noticed that the hashes were blank, renamed the helper and ran all of it again. The results above are from the second attempt, with the first 16 hex digits of every hash printed and read.

## What the tests check

**Numbers.** `tests/charts.test.js` loads `data/tourism.csv` with its own plain reader (not the dashboard's CSV code), works out what every chart should show, then renders each chart in all four modes (English or Arabic, Western or Arabic-Indic digits) at six widths from 280 to 1000 px. For every data point it checks the raw value in the drawing, the text of the label (read back from Arabic-Indic digits and separators to a number), the numbers in the point's accessible name, every table cell, and the numbers in each text summary. Values that are shown rounded are checked to be within half a unit of the last shown digit. The table cells holding source figures must show them exactly.

**Known answers.** The percentage-point and percent-change helpers are checked against `tests/known-answers.json`, which `tests/known_answers.py` computes in exact decimal and fraction arithmetic in Python without any of the dashboard's code. The same figures are checked against the metrics file that the tourism analysis project's own Python run produced. The hand-checkable cases are in `tests/stats.test.js`: 200 to 250 is 25 percent, 50 to 40 is minus 20 percent, 10.0 to 12.5 is 2.5 points, 40% to 50% is 10 points and 25 percent. The contrast formula is checked against Python for black on white (21), white on white (1), #767676 on white (4.54) and #777777 on white (4.48).

**Formatting.** Integers, decimals, percentages, signed values, years without grouping, compact axis numbers, quarter labels and dates, in the four combinations of language and digit style. The Gregorian calendar is pinned in the locale and the test shows what Umm al-Qura would print for the same date (year 1448). The date is the same day with the process time zone set to Los Angeles, Kiritimati, Riyadh and UTC.

**Structure.** Every chart has a non-empty title and description inside the SVG, a summary paragraph, a status line with `aria-live="polite"`, a toggle whose `aria-controls` points at an existing table container that starts hidden, a captioned table with column and row headers, exactly one tab stop, and a distinct name on every point. No colour is written in the markup or in the scripts, ids are unique and headings never skip a level.

**Direction.** Line charts: the first quarter is left of the second in English and right of it in Arabic, and the Arabic chart is the exact mirror image of the English one. Bar charts start at the left edge in English and the right edge in Arabic. In the diverging chart an increase points to the end side. The arrow-key resolver is checked for both directions, for the clamp at both ends and for Home and End.

**Contrast.** Every colour token must be used in at least one pair, both dark blocks must be identical, the print block must equal the light block, and every gated pair must pass in the light, dark and print themes. A weak colour put into a copy of the tokens is reported as failing, so the check can fail.

**Data.** The generated data file equals what the generator would write now. The seven copied data files match `data/CHECKSUMS.sha256`, and the copies equal the originals in the tourism analysis project (this ran; it is skipped only when that folder is not beside this one). The CSV reader and the data checks refuse a duplicate quarter, a blank, a negative number, text in a number, a percentage above 100, a decimal count, a bad quarter label, a skipped quarter and an empty file.

**Project files.** The code makes no request and loads nothing from outside, and the readme and the three reports exist and are not empty.

## Breaking a copy of the project

`scripts/mutation-check.js` makes 20 deliberate mistakes, one at a time, in a copy in the temp folder and runs `node --test` on the copy. The unmodified copy passes. Mistakes include: percentage-point change without the rounding, percent change divided by the end value, a point value 0.1 off, no `<desc>`, no mirroring, labels that collide, hit areas of 16 px, a digit switch that does nothing, grouped years, a light grey that fails contrast, a second-series colour below 3:1, a physical margin in the CSS, a missing Arabic text, arrow keys that wrap, the share shown with one decimal, a status line that is not a live region, a figure edited in the page data, the CSV edited without rebuilding, and table headers without scope. All 20 were caught.

The first run caught 19. The mistake that survived was the date locale without a pinned calendar: this version of Node already uses the Gregorian calendar for `ar-SA`, so no test could tell. I added the test that checks the pinned calendar in the locale itself, and the second run caught it.

## Contrast: failures found and fixed

The colours were my first choice, before any ratio was computed. The first measurement (`reports/history/contrast-before.json`) found 8 failing pairs: in the light theme `muted-on-bg` 4.25, `muted-on-surface-2` 3.91, `s2-on-surface` 2.68, `axis-on-surface` 2.92 and `border-on-surface` 1.77; in the dark theme `muted-on-surface-2` 4.44, `on-accent-on-accent` 2.94 and `border-on-surface` 1.78. The print theme repeats the light tokens and had the same five. I changed seven tokens (`--muted`, `--border`, `--axis`, `--s2` in the light theme; `--muted`, `--on-accent`, `--border` in the dark theme). After the fix all 18 gated pairs pass in each of the three themes. `reports/accessibility.md` has the before and after ratio of each pair and every token value.

## Browser run

`scripts/browser-check.js` starts headless Microsoft Edge with an empty profile, drives it with real key events, and measures the page. 36 of 36 checks passed. It also made 481 requests in the run, none to anything but a local file and none failed, and it logged no console error, warning or script exception.

- Tab order: 16 stops, equal to the page order, skip link first, a visible focus indicator on every stop. A last Tab leaves the page.
- Keys in English (14 steps) and Arabic (5 steps): arrow keys, Home and End move between points, stop at the ends, and the status line equals the accessible name of the focused point. ArrowLeft moves to the next quarter in Arabic.
- Enter opens a table and Space closes it. Space on the Arabic option switches the page to `lang="ar"` and `dir="rtl"`, and the choice survives a reload.
- In the Arabic page the first quarter is the right-most point and the value axis labels are on the right.
- No sideways scroll at 320, 390, 768, 1280 and 2000 px (English) and at 320, 390, 768 and 1280 px (Arabic). Examples: document 320 px in a 320 px window; 1265 px in a 1265 px window (the rest of the 1280 px is the scroll bar).
- Target sizes: options, buttons, chart points and the source link are all at least 44 by 44 px at 390 and 1280 px.
- The page painted 14 different colours in the light theme and 15 in the dark theme; every one is one of the 16 tokens.
- Auto follows the system setting; a chosen theme beats the system setting both ways.
- With reduced motion on, transitions are cut to 0.001 s or less; without it they are 0.15 s.
- Print: with print media emulated, the settings, status lines and keyboard card are hidden, every table is visible and the dark theme prints with the light tokens. The browser's PDF export of the page made 8 pages.
- The browser's accessibility tree gives every button, option and link a name, gives each chart a name and a description, gives all 33 data points names, and exposes column and row headers in an open table.

Eleven screenshots and a print preview are in `reports/images/`: English and Arabic, wide (1280 px) and narrow (390 px), light and dark; the Arabic page with Arabic-Indic digits; the narrow page with a table open; the Arabic page with a chart point focused. I looked at several of them and at close crops of individual charts, including the 320 px width. The print preview is the page drawn with print styles on a wide screen, not a paginated print.

## Things the checks found that I fixed

- The "100%" tick label of a bar chart ran outside the drawing at 280 px. The padding now includes half of the widest tick label.
- Chart points had a 32 px hit area; they now have 44 px. The source link was 21 px high; it is now 44 px.
- A focused chart point showed a square outline as well as its ring; the outline is off and the ring is the indicator.
- The ring of a focused bar row covered the first letters of the quarter label; the labels now start 8 px in.
- Summaries said "Hotels was 4.1" and gave no unit for nights; they now say "stayed at 4.1 nights". The Saudi-share sentence said the share fell "in every quarter", which is not true of the first one; it now says it fell from each quarter to the next.

## What I could not run or verify

- No screen reader was used. Whether the status line and the point names are announced twice, and how the chart groups sound, is unknown.
- No person used the dashboard.
- An automated checker (axe-core, pa11y) was not run: none is installed here, and I did not install one.
- Only Microsoft Edge was used. Other browsers, forced-colors mode and a real phone were not tried. The 390 px runs are Edge with a phone-sized window and the mobile flag.
- The Arabic text is my own. A fluent Arabic reader has not reviewed it. In particular the term for serviced apartments, the names for the two digit styles and "percentage point" are choices I could not check.
- The saved language choice survived a reload in Edge from a local file. Other browsers may refuse local storage for local files; the code then falls back to the browser language.
- The PDF export of the print view was counted (8 pages) but I could not open it as images here, so I did not look at the page breaks.
- Label plates and tick spacing use an estimate of text width. I checked the result in Edge with the system fonts of this computer; a different font could change it.
- I did not measure speed or memory.

## Doubts

- Mirroring the value axis as well as the time axis in the Arabic page is a design decision. Some readers may expect numbers to stay left to right. The reason is in `reports/findings.md`.
- In headless Edge, after a Tab press leaves the document, arrow, Home and End events from the debugging connection stopped reaching the page. I did not find the cause and I do not think it is in the page: a listener on the document never saw those events. The browser check does the Tab walk, runs the arrow-key tests separately and tests "Tab leaves the page" last.
- A negative number in Arabic text has its minus sign at the right end of the number (the start of the Arabic reading direction), as `Intl` formats it. To a reader used to left-to-right numbers it can look like a trailing minus.
