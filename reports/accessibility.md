# Accessibility record

This file is written by `node scripts/a11y-record.js` from the CSS colour tokens, the pair list, the keyboard map and the output of `scripts/browser-check.js`. Do not edit it by hand: run the scripts again. Nothing in it was typed from memory.

## What was and was not checked

Checked by script: colour contrast of every pair of colours in the light, dark and print themes; the keyboard map; tab order and visible focus; accessible names and descriptions as the browser computes them; target sizes; sideways overflow at nine widths; the colours the page really paints; theme, print and reduced-motion behaviour.

Not done:

- No screen reader was used. The names and descriptions below come from the browser's accessibility tree, which is not the same as hearing them read out.
- No person used the dashboard. There are no user-testing results.
- An automated checker (axe-core, pa11y) was not run: none is installed on this computer and I did not install one.
- Forced-colors mode and browsers other than Microsoft Edge were not tested.
- The Arabic text has not been read by a fluent Arabic reader.
- This is not a claim of WCAG conformance. It lists what was measured.

## Colour contrast

Method: the WCAG 2 relative-luminance formula, written in `src/contrast.js` and checked against ratios computed separately in Python (`tests/known_answers.py`). Text pairs need 4.5 : 1 (WCAG 1.4.3). Graphic pairs need 3 : 1 (1.4.11): chart lines, markers, bar outlines, borders of controls and focus indicators. Decoration pairs (gridlines, card borders) are measured but not gated, because the values are written on every mark and the borders carry no information. Ratios are cut to two decimals, not rounded, so 4.499 is never shown as 4.50.

The page has one set of colour tokens per theme. The dark theme is used when the system asks for it and the page is on Auto, or when Dark is chosen. Print always uses the light tokens, so the print block is measured too.

Pairs measured: 21 per theme (8 text, 10 graphic, 3 decoration).

| Theme | Gated pairs | Passed | Failed |
| --- | --- | --- | --- |
| light | 18 | 18 | none |
| dark | 18 | 18 | none |
| print | 18 | 18 | none |

### Failures found and fixed

First measurement, with the colours I chose before looking at any ratio (`reports/history/contrast-before.json`):

| Theme | Gated pairs | Passed | Failed |
| --- | --- | --- | --- |
| light | 18 | 13 | 5 (muted-on-bg 4.25 (needs 4.5); muted-on-surface-2 3.91 (needs 4.5); s2-on-surface 2.68 (needs 3); axis-on-surface 2.92 (needs 3); border-on-surface 1.77 (needs 3)) |
| dark | 18 | 15 | 3 (muted-on-surface-2 4.44 (needs 4.5); on-accent-on-accent 2.94 (needs 4.5); border-on-surface 1.78 (needs 3)) |
| print | 18 | 13 | 5 (muted-on-bg 4.25 (needs 4.5); muted-on-surface-2 3.91 (needs 4.5); s2-on-surface 2.68 (needs 3); axis-on-surface 2.92 (needs 3); border-on-surface 1.77 (needs 3)) |

Colour tokens changed to fix them (before, then after):

| Theme | Token | Before | After |
| --- | --- | --- | --- |
| light | --muted | #667785 | #566676 |
| light | --border | #b8c4cd | #7b8a96 |
| light | --axis | #8a99a5 | #75848f |
| light | --s2 | #e08a1e | #c76a0a |
| dark | --muted | #8497a6 | #8fa2b1 |
| dark | --on-accent | #ffffff | #0b1720 |
| dark | --border | #3a4b5a | #6a7d8e |

Before and after for each pair that failed in any theme:

| Pair | Theme | Before | After | Result |
| --- | --- | --- | --- | --- |
| muted-on-bg | light | 4.25 : 1 (needs 4.5) | 5.43 : 1 | pass |
| muted-on-surface-2 | light | 3.91 : 1 (needs 4.5) | 4.99 : 1 | pass |
| muted-on-surface-2 | dark | 4.44 : 1 (needs 4.5) | 5.09 : 1 | pass |
| s2-on-surface | light | 2.68 : 1 (needs 3) | 3.82 : 1 | pass |
| axis-on-surface | light | 2.92 : 1 (needs 3) | 3.85 : 1 | pass |
| border-on-surface | light | 1.77 : 1 (needs 3) | 3.54 : 1 | pass |
| border-on-surface | dark | 1.78 : 1 (needs 3) | 3.78 : 1 | pass |
| on-accent-on-accent | dark | 2.94 : 1 (needs 4.5) | 6.15 : 1 | pass |

The print theme repeats the light tokens, so its failures and fixes are the light ones.

### Every pair, light theme

| Pair | Used for | Colours (front on back) | Ratio | Needed | Result |
| --- | --- | --- | --- | --- | --- |
| --ink on --bg | Body text on the page background | #17232e on #f3f6f8 | 14.69 : 1 | 4.5 : 1 | pass |
| --ink on --surface | Headings, body text, chart labels and label plates on cards and the header | #17232e on #ffffff | 15.95 : 1 | 4.5 : 1 | pass |
| --ink on --surface-2 | Table header cells, the status line, key caps and a hovered chart row | #17232e on #e7edf1 | 13.50 : 1 | 4.5 : 1 | pass |
| --muted on --bg | Notes on the page background | #566676 on #f3f6f8 | 5.43 : 1 | 4.5 : 1 | pass |
| --muted on --surface | Secondary text, axis tick labels, units and the lede | #566676 on #ffffff | 5.90 : 1 | 4.5 : 1 | pass |
| --muted on --surface-2 | Axis labels inside a hovered chart row | #566676 on #e7edf1 | 4.99 : 1 | 4.5 : 1 | pass |
| --link on --surface | Links | #1565c0 on #ffffff | 5.74 : 1 | 4.5 : 1 | pass |
| --on-accent on --accent | Text of the selected option in a setting | #ffffff on #0f6b7a | 6.16 : 1 | 4.5 : 1 | pass |
| --s1 on --surface | First series: line, marker, bar and its outline | #178aa3 on #ffffff | 4.03 : 1 | 3 : 1 | pass |
| --s2 on --surface | Second series: dashed line, marker, hatched bar stripes and outline | #c76a0a on #ffffff | 3.82 : 1 | 3 : 1 | pass |
| --s3 on --surface | Total series: dotted bar and outline | #5b6b78 on #ffffff | 5.49 : 1 | 3 : 1 | pass |
| --axis on --surface | Baseline and zero line of a chart | #75848f on #ffffff | 3.85 : 1 | 3 : 1 | pass |
| --border on --surface | Borders of options, buttons, key caps and scrollable tables | #7b8a96 on #ffffff | 3.54 : 1 | 3 : 1 | pass |
| --focus on --surface | Focus indicator on cards and the header | #1d6fe5 on #ffffff | 4.71 : 1 | 3 : 1 | pass |
| --focus on --bg | Focus indicator on the page background | #1d6fe5 on #f3f6f8 | 4.34 : 1 | 3 : 1 | pass |
| --focus on --surface-2 | Focus ring on a hovered chart row | #1d6fe5 on #e7edf1 | 3.98 : 1 | 3 : 1 | pass |
| --accent on --surface | Selected option fill against the header | #0f6b7a on #ffffff | 6.16 : 1 | 3 : 1 | pass |
| --accent on --surface-2 | Edge of the status line | #0f6b7a on #e7edf1 | 5.22 : 1 | 3 : 1 | pass |
| --grid on --surface | Gridlines (values are also written on every mark) | #dfe6ea on #ffffff | 1.26 : 1 | not gated | decoration |
| --rule on --surface | Card borders and row separators | #d6dee4 on #ffffff | 1.36 : 1 | not gated | decoration |
| --rule on --bg | Card borders against the page background | #d6dee4 on #f3f6f8 | 1.25 : 1 | not gated | decoration |

### Every pair, dark theme

| Pair | Used for | Colours (front on back) | Ratio | Needed | Result |
| --- | --- | --- | --- | --- | --- |
| --ink on --bg | Body text on the page background | #e6edf2 on #101820 | 15.13 : 1 | 4.5 : 1 | pass |
| --ink on --surface | Headings, body text, chart labels and label plates on cards and the header | #e6edf2 on #18222c | 13.61 : 1 | 4.5 : 1 | pass |
| --ink on --surface-2 | Table header cells, the status line, key caps and a hovered chart row | #e6edf2 on #223040 | 11.34 : 1 | 4.5 : 1 | pass |
| --muted on --bg | Notes on the page background | #8fa2b1 on #101820 | 6.79 : 1 | 4.5 : 1 | pass |
| --muted on --surface | Secondary text, axis tick labels, units and the lede | #8fa2b1 on #18222c | 6.11 : 1 | 4.5 : 1 | pass |
| --muted on --surface-2 | Axis labels inside a hovered chart row | #8fa2b1 on #223040 | 5.09 : 1 | 4.5 : 1 | pass |
| --link on --surface | Links | #6cb0ff on #18222c | 7.12 : 1 | 4.5 : 1 | pass |
| --on-accent on --accent | Text of the selected option in a setting | #0b1720 on #2fa4b8 | 6.15 : 1 | 4.5 : 1 | pass |
| --s1 on --surface | First series: line, marker, bar and its outline | #3db7d1 on #18222c | 6.81 : 1 | 3 : 1 | pass |
| --s2 on --surface | Second series: dashed line, marker, hatched bar stripes and outline | #f0a244 on #18222c | 7.63 : 1 | 3 : 1 | pass |
| --s3 on --surface | Total series: dotted bar and outline | #9fb0bd on #18222c | 7.22 : 1 | 3 : 1 | pass |
| --axis on --surface | Baseline and zero line of a chart | #6f8394 on #18222c | 4.10 : 1 | 3 : 1 | pass |
| --border on --surface | Borders of options, buttons, key caps and scrollable tables | #6a7d8e on #18222c | 3.78 : 1 | 3 : 1 | pass |
| --focus on --surface | Focus indicator on cards and the header | #5aa2ff on #18222c | 6.17 : 1 | 3 : 1 | pass |
| --focus on --bg | Focus indicator on the page background | #5aa2ff on #101820 | 6.85 : 1 | 3 : 1 | pass |
| --focus on --surface-2 | Focus ring on a hovered chart row | #5aa2ff on #223040 | 5.14 : 1 | 3 : 1 | pass |
| --accent on --surface | Selected option fill against the header | #2fa4b8 on #18222c | 5.46 : 1 | 3 : 1 | pass |
| --accent on --surface-2 | Edge of the status line | #2fa4b8 on #223040 | 4.55 : 1 | 3 : 1 | pass |
| --grid on --surface | Gridlines (values are also written on every mark) | #263644 on #18222c | 1.29 : 1 | not gated | decoration |
| --rule on --surface | Card borders and row separators | #2a3a48 on #18222c | 1.37 : 1 | not gated | decoration |
| --rule on --bg | Card borders against the page background | #2a3a48 on #101820 | 1.53 : 1 | not gated | decoration |

### Every pair, print theme

| Pair | Used for | Colours (front on back) | Ratio | Needed | Result |
| --- | --- | --- | --- | --- | --- |
| --ink on --bg | Body text on the page background | #17232e on #f3f6f8 | 14.69 : 1 | 4.5 : 1 | pass |
| --ink on --surface | Headings, body text, chart labels and label plates on cards and the header | #17232e on #ffffff | 15.95 : 1 | 4.5 : 1 | pass |
| --ink on --surface-2 | Table header cells, the status line, key caps and a hovered chart row | #17232e on #e7edf1 | 13.50 : 1 | 4.5 : 1 | pass |
| --muted on --bg | Notes on the page background | #566676 on #f3f6f8 | 5.43 : 1 | 4.5 : 1 | pass |
| --muted on --surface | Secondary text, axis tick labels, units and the lede | #566676 on #ffffff | 5.90 : 1 | 4.5 : 1 | pass |
| --muted on --surface-2 | Axis labels inside a hovered chart row | #566676 on #e7edf1 | 4.99 : 1 | 4.5 : 1 | pass |
| --link on --surface | Links | #1565c0 on #ffffff | 5.74 : 1 | 4.5 : 1 | pass |
| --on-accent on --accent | Text of the selected option in a setting | #ffffff on #0f6b7a | 6.16 : 1 | 4.5 : 1 | pass |
| --s1 on --surface | First series: line, marker, bar and its outline | #178aa3 on #ffffff | 4.03 : 1 | 3 : 1 | pass |
| --s2 on --surface | Second series: dashed line, marker, hatched bar stripes and outline | #c76a0a on #ffffff | 3.82 : 1 | 3 : 1 | pass |
| --s3 on --surface | Total series: dotted bar and outline | #5b6b78 on #ffffff | 5.49 : 1 | 3 : 1 | pass |
| --axis on --surface | Baseline and zero line of a chart | #75848f on #ffffff | 3.85 : 1 | 3 : 1 | pass |
| --border on --surface | Borders of options, buttons, key caps and scrollable tables | #7b8a96 on #ffffff | 3.54 : 1 | 3 : 1 | pass |
| --focus on --surface | Focus indicator on cards and the header | #1d6fe5 on #ffffff | 4.71 : 1 | 3 : 1 | pass |
| --focus on --bg | Focus indicator on the page background | #1d6fe5 on #f3f6f8 | 4.34 : 1 | 3 : 1 | pass |
| --focus on --surface-2 | Focus ring on a hovered chart row | #1d6fe5 on #e7edf1 | 3.98 : 1 | 3 : 1 | pass |
| --accent on --surface | Selected option fill against the header | #0f6b7a on #ffffff | 6.16 : 1 | 3 : 1 | pass |
| --accent on --surface-2 | Edge of the status line | #0f6b7a on #e7edf1 | 5.22 : 1 | 3 : 1 | pass |
| --grid on --surface | Gridlines (values are also written on every mark) | #dfe6ea on #ffffff | 1.26 : 1 | not gated | decoration |
| --rule on --surface | Card borders and row separators | #d6dee4 on #ffffff | 1.36 : 1 | not gated | decoration |
| --rule on --bg | Card borders against the page background | #d6dee4 on #f3f6f8 | 1.25 : 1 | not gated | decoration |

## Keyboard map

One table in `src/keys.js` drives the key handler, the keyboard card on the page and this list. Arrow keys follow what is on screen: in Arabic the time axis runs right to left, so ArrowLeft goes to the next quarter.

| Where | Left to right | Right to left | What it does |
| --- | --- | --- | --- |
| page | Tab | Tab | Move to the next control or chart. Each chart is one stop; the arrow keys move inside it. |
| page | Shift+Tab | Shift+Tab | Move back to the previous control or chart. |
| chart | ArrowRight | ArrowLeft | Next quarter in the reading direction, or the next bar. |
| chart | ArrowLeft | ArrowRight | Previous quarter, or the previous bar. |
| chart | ArrowDown | ArrowDown | Line charts: the other line at the same quarter. Bar charts: the next bar. |
| chart | ArrowUp | ArrowUp | Line charts: the other line at the same quarter. Bar charts: the previous bar. |
| chart | Home | Home | First quarter of the line, or the first bar. |
| chart | End | End | Last quarter of the line, or the last bar. |
| button | Enter or Space | Enter or Space | Press the focused button, for example Show as table. |
| options | ArrowLeft or ArrowRight or ArrowUp or ArrowDown | ArrowLeft or ArrowRight or ArrowUp or ArrowDown | Change the selected option inside Language, Digits or Theme. |

Each documented key was pressed as a real key event in Edg/158.0.4370.45 and the result read back. English:

| Step | Result |
| --- | --- |
| line: focus the first point | pass |
| line: ArrowRight goes to the next quarter | pass |
| line: ArrowRight stops at the last quarter | pass |
| line: ArrowDown switches to the second line at the same quarter | pass |
| line: Home goes to the first quarter of this line | pass |
| line: End goes to the last quarter of this line | pass |
| line: ArrowUp goes back to the first line | pass |
| line: ArrowLeft goes to the previous quarter | pass |
| line: only the focused point is a tab stop (roving tabindex) | pass |
| bars: ArrowDown goes to the next bar | pass |
| bars: End goes to the last bar | pass |
| bars: ArrowDown stops at the last bar | pass |
| bars: ArrowUp goes to the previous bar | pass |
| bars: Home goes to the first bar | pass |

Arabic:

| Step | Result |
| --- | --- |
| Arabic line: ArrowLeft goes to the next quarter (time runs right to left) | pass |
| Arabic line: ArrowLeft again goes to the third quarter | pass |
| Arabic line: ArrowRight goes back to the previous quarter | pass |
| Arabic line: ArrowRight stops at the first quarter | pass |
| Arabic line: End goes to the last (latest) quarter | pass |

### Tab order and focus indicator (English page, wide)

Every stop was reached with the Tab key, in the order of the page, and the focus indicator was measured on each.

| # | Stop | Visible indicator | Measured |
| --- | --- | --- | --- |
| 1 | skip link | yes | outline 3px solid |
| 2 | option lang=en | yes | outline 3px solid |
| 3 | option digits=latn | yes | outline 3px solid |
| 4 | option theme=light | yes | outline 3px solid |
| 5 | chart occupancy point 0 | yes | ring stroke 3px |
| 6 | button "Show as table" | yes | outline 3px solid |
| 7 | chart stay point 0 | yes | ring stroke 3px |
| 8 | button "Show as table" | yes | outline 3px solid |
| 9 | chart employees point 0 | yes | ring stroke 3px |
| 10 | button "Show as table" | yes | outline 3px solid |
| 11 | chart share point 0 | yes | ring stroke 3px |
| 12 | button "Show as table" | yes | outline 3px solid |
| 13 | chart change point 0 | yes | ring stroke 3px |
| 14 | button "Show as table" | yes | outline 3px solid |
| 15 | link "Open the publication on " | yes | outline 3px solid |
| 16 | scrollable table | yes | outline 3px solid |

### Accessible names (from the browser's accessibility tree, English page)

Buttons, options, links, chart groups, regions and headings. Chart groups carry a description (the length is given). The chart points are images with their own names; they are counted in the checks below, not listed here.

| Role | Name | Description |
| --- | --- | --- |
| link | Skip to the content |  |
| heading | Saudi tourism: occupancy, stays and employees |  |
| group | Language |  |
| group | Digits |  |
| group | Theme |  |
| region | Change from Q1 2024 to Q1 2025 |  |
| region | Room occupancy by quarter |  |
| region | Average length of stay |  |
| region | Tourism employees, Saudi and non-Saudi |  |
| region | Saudi share of tourism employees |  |
| region | Change in employees, first to last quarter |  |
| region | Source and limits of the data |  |
| region | Keyboard |  |
| heading | About this project |  |
| radio | English |  |
| radio | العربية |  |
| radio | Western digits, 0123 |  |
| radio | Arabic-Indic digits, ٠١٢٣ |  |
| radio | Auto |  |
| radio | Light |  |
| radio | Dark |  |
| heading | Change from Q1 2024 to Q1 2025 |  |
| heading | Room occupancy by quarter |  |
| group | Room occupancy by quarter | 896 characters |
| region | Room occupancy by quarter: table, scrollable |  |
| heading | Average length of stay |  |
| group | Average length of stay | 902 characters |
| heading | Tourism employees, Saudi and non-Saudi |  |
| group | Tourism employees, Saudi and non-Saudi | 704 characters |
| heading | Saudi share of tourism employees |  |
| group | Saudi share of tourism employees | 652 characters |
| heading | Change in employees, first to last quarter |  |
| group | Change in employees, first to last quarter | 563 characters |
| heading | Source and limits of the data |  |
| heading | Limits |  |
| heading | Keyboard |  |
| region | Keyboard |  |
| button | Hide table |  |
| button | Show as table |  |
| button | Show as table |  |
| button | Show as table |  |
| button | Show as table |  |
| link | Open the publication on the publisher’s site |  |
| heading | Hotel occupancy |  |
| heading | Apartment occupancy |  |
| heading | Tourism employees |  |
| heading | Saudi share of employees |  |

### Target sizes

Smallest width and height, in CSS px, of each kind of control. WCAG 2.2 asks for 24 by 24 at least (2.5.8); this project aims for 44 by 44 on controls and chart points.

| Viewport | Kind | Count | Smallest width | Smallest height |
| --- | --- | --- | --- | --- |
| 390 px wide | option (radio) | 7 | 58.1 | 44 |
| 390 px wide | button | 5 | 127.6 | 44 |
| 390 px wide | link | 1 | 308.5 | 44 |
| 390 px wide | chart point | 33 | 44 | 44 |
| 390 px wide | scrollable table | 2 | 324 | 325.5 |
| 1280 px wide | option (radio) | 7 | 58.1 | 44 |
| 1280 px wide | button | 5 | 127.6 | 44 |
| 1280 px wide | link | 1 | 308.5 | 44 |
| 1280 px wide | chart point | 33 | 44 | 44 |
| 1280 px wide | scrollable table | 2 | 502 | 325.5 |

### Page width

| Language | Viewport | Document width | Window width | Result |
| --- | --- | --- | --- | --- |
| en | 320 px | 320 | 320 | no sideways scroll |
| en | 390 px | 390 | 390 | no sideways scroll |
| en | 768 px | 753 | 753 | no sideways scroll |
| en | 1280 px | 1265 | 1265 | no sideways scroll |
| en | 2000 px | 1985 | 1985 | no sideways scroll |
| ar | 320 px | 320 | 320 | no sideways scroll |
| ar | 390 px | 390 | 390 | no sideways scroll |
| ar | 768 px | 753 | 753 | no sideways scroll |
| ar | 1280 px | 1265 | 1265 | no sideways scroll |

### Everything the browser run checked

| Check | What it tests | Result |
| --- | --- | --- |
| landmarks | One banner, one main and one contentinfo landmark; the skip link target exists | pass |
| lang-dir-en | English page: lang="en" and dir="ltr" | pass |
| title-en | The document title names the period | pass |
| headings | Headings never skip a level and there is one h1 | pass |
| charts-present | Five charts, each with a title, a description of 40 or more characters, a summary, a live status line, a table and a toggle that points at it | pass |
| one-tab-stop-per-chart | Every chart is one tab stop and every data point has a name | pass |
| skip-link-first | The skip link is the first tab stop | pass |
| tab-order-follows-page | The tab order is the page order: 16 stops, nothing skipped, nothing extra | pass |
| focus-visible-all-stops | Every tab stop shows a visible focus indicator (outline or ring of 2px or more) | pass |
| arrow-keys-en | Arrow keys, Home and End move between data points, the status line follows the focus, and movement stops at the ends (English) | pass |
| status-line-text | The live status line holds the value of the focused point | pass |
| table-toggle-keyboard | Enter opens the table and Space closes it; the button state and label follow | pass |
| lang-switch-keyboard | Space on the Arabic option switches the page to Arabic: lang="ar", dir="rtl", Arabic title | pass |
| saved-choice-survives-reload | The chosen language is kept after a reload | pass |
| lang-dir-ar | Arabic page: lang="ar" and dir="rtl" | pass |
| charts-present-ar | Arabic page: five charts with titles, descriptions, summaries, status lines and tables | pass |
| layout-mirrors | The layout mirrors: the title block is on the right of the header and the settings on the left; key-figure labels start at the right edge of their cards | pass |
| time-axis-rtl-in-page | In the Arabic page the first quarter is the right-most point and the latest quarter the left-most; the value axis labels are on the right | pass |
| arrow-keys-ar | Arrow keys follow the mirrored time axis in Arabic | pass |
| status-line-text-ar | The Arabic status line holds the focused value (63.0) with Arabic words | pass |
| digit-style | Western digits: no Arabic-Indic digit on the page; Arabic-Indic digits: no Western digit in the figures | pass |
| no-horizontal-scroll | The page does not scroll sideways at 320, 390, 768, 1280 and 2000 px (English) and 320, 390, 768 and 1280 px (Arabic); nothing sticks out of the viewport | pass |
| target-size-24 | Every control, link and chart point is at least 24 by 24 CSS px (WCAG 2.2 target size, minimum) at 390 and 1280 px | pass |
| target-size-44-controls | Options, buttons and chart points are at least 44 by 44 px (the larger target this project aims for) | pass |
| colours-in-tokens | Every text, background, border, outline, fill and stroke colour the page actually paints (light and dark, with a point focused and a table open) is one of the 16 tokens that scripts/a11y-record.js measures | pass |
| theme-auto-follows-system | Auto follows the system setting (dark system gives the dark tokens, light system the light tokens) | pass |
| theme-choice-beats-system | A chosen theme beats the system setting in both directions | pass |
| reduced-motion | With reduced motion on, transitions are cut to 0.001 s or less; without it they run | pass |
| print-stylesheet | Print: settings, status lines and the keyboard card are hidden, every table is shown, and the dark theme prints with the light tokens | pass |
| accessible-names | Every button, option and link in the page has an accessible name in the browser's accessibility tree | pass |
| chart-names-and-descriptions | Each of the five charts is a named group with a description; every data point is an image with its own name | pass |
| table-structure | The open table exposes column and row headers | pass |
| no-console-errors | No console error, warning or script exception during the whole run | pass |
| no-network | The page made no request except to local files (325 requests, 0 failed) | pass |
| focus-ring-in-screenshot-state | The Arabic keyboard-focus screenshot was taken with a chart point focused and its ring showing | pass |
| no-keyboard-trap | One more Tab after the last stop leaves the page content (no keyboard trap) | pass |

Browser: Edg/158.0.4370.45, headless, empty profile. 481 requests were made during the run; 0 went anywhere other than a local file. The colours the page painted that are not one of the 16 tokens: light 0, dark 0.

Headless Edge has one quirk that I met while writing the check: after a Tab press leaves the document, arrow, Home and End events sent through the debugging connection stop reaching the page for the rest of that session. I did not find the cause. The listener on the document never saw those events, so it does not look like a fault in the page code. The check therefore does the Tab walk, runs the arrow-key tests in a fresh state and tests "Tab leaves the page" last.

## Things the design does for accessibility

- Every chart has a title and a description inside the SVG, a text summary written from the numbers, a table of all its values behind a "Show as table" button, and a status line (`aria-live="polite"`) that repeats the value of the focused point.
- Each chart is one tab stop. Inside it the arrow keys, Home and End move between points (roving tabindex). Movement stops at the ends and does not wrap.
- Colour is never the only carrier. The two series differ by line dash and marker shape in the line charts and by solid fill versus diagonal hatch in the bar charts; the total is dotted. Every mark has its value written next to it, or inside a label plate that keeps the text contrast, where the segment is wide enough.
- Where a bar segment is too narrow for its number (phone widths), the number is left off the drawing and is still in the table, the status line and the point's name. This is a choice: it trades some numbers on screen for labels that do not collide.
- The focus ring of a chart point is drawn in the SVG, so it does not depend on browser outline support for SVG elements.
- Direction: `dir` and `lang` change on the root element, CSS uses logical properties only (a test fails on `left`/`right` properties), and the chart code works in logical x and mirrors at the end.
- Reduced motion: transitions are cut to 0.001 s when the system asks for it. There is no animation beyond short colour and border transitions.

