# Findings

Written by `node scripts/write-findings.js`. The numbers are read from `data/tourism.csv` by the same code the dashboard uses. The statistics are historical and official national aggregates; nothing here is a forecast or a cause. See the limits at the end.

## What the figures show

Change from Q1 2024 to Q1 2025 (first and last quarter only):

- Hotel occupancy: +2.1 percentage points (60.9% in Q1 2024, 63.0% in Q1 2025).
- Apartment occupancy: -3.8 percentage points (54.5% in Q1 2024, 50.7% in Q1 2025).
- Tourism employees: +4.1% (944,299 in Q1 2024, 983,253 in Q1 2025), +38,954 people.
- Saudi share of employees: -1.48 percentage points (26.23% in Q1 2024, 24.75% in Q1 2025).

### Room occupancy by quarter

Hotels went from 60.9% in Q1 2024 to 63.0% in Q1 2025, a change of +2.1 percentage points. The lowest quarter was Q3 2024 (46.1%) and the highest was Q1 2025 (63.0%). Serviced apartments and other facilities went from 54.5% in Q1 2024 to 50.7% in Q1 2025, a change of -3.8 percentage points. The lowest quarter was Q1 2025 (50.7%) and the highest was Q3 2024 (58.0%).

### Average length of stay

Hotels stayed at 4.1 nights in both Q1 2024 and Q1 2025, so there was no change. The lowest quarter was Q4 2024 (3.6 nights) and the highest was Q2 2024 (5.2 nights). Serviced apartments and other facilities went from 2.2 nights in Q1 2024 to 2.1 nights in Q1 2025, a change of -0.1 nights. The lowest quarter was Q2 2024 (2.1 nights) and the highest was Q1 2024 (2.2 nights).

### Tourism employees, Saudi and non-Saudi

Total tourism employees went from 944,299 in Q1 2024 to 983,253 in Q1 2025, a change of +38,954 (+4.1%). Saudi employees changed by -4,344 and non-Saudi employees by +43,298. Each bar is a count for one quarter, so the bars should not be added together.

### Saudi share of tourism employees

Saudi employees were 26.23% of all tourism employees in Q1 2024 and 24.75% in Q1 2025, a change of -1.48 percentage points. The share fell from each quarter to the next. The highest share was in Q1 2024 (26.23%) and the lowest in Q1 2025 (24.75%).

### Change in employees, first to last quarter

Between Q1 2024 and Q1 2025, total employees changed by +4.1%, Saudi employees by -1.8% and non-Saudi employees by +6.2%. Only the first and last quarters are compared.

## What I noticed in the numbers

- Apartments were fuller than hotels in one quarter only: Q3 2024, by 11.9 percentage points. In the other quarters hotels were at least as full.
- The Saudi employee count was lowest in Q3 2024 (240,771). It rose in each later quarter but stayed below its Q1 2024 level. Counts by quarter: 247,713, 245,905, 240,771, 242,073, 243,369.
- The Saudi share fell in every step because, in percent, the Saudi count grew more slowly than the non-Saudi count or fell faster. Quarter-to-quarter change in percent, Saudi: -0.7%, -2.1%, +0.5%, +0.5%; non-Saudi: +2.4%, -0.8%, +2.3%, +2.1%. This is arithmetic on the published counts and says nothing about why they moved.
- The share change needs care with rounding. With one decimal the two ends read 26.2% and 24.8%, which differ by 1.4 points, but the exact change is 1.48 points. The dashboard shows the share with two decimals, so the change a reader works out from the printed ends (1.48) equals the printed change. A test checks this.
- Occupancy changes are in percentage points, employee changes are in percent. A move from 40% to 50% occupancy is 10 percentage points and 25 percent; the dashboard never uses the second form for occupancy.
- The first and last quarter hide the middle. Hotel occupancy ends 2.1 points up, but it fell to 46.1% in Q3 2024 on the way. The key-figure card says it compares only two quarters for that reason.

## Why each chart is the type it is

| Question | Chart | Why this and not another |
| --- | --- | --- |
| How full were hotel rooms and apartment rooms in each quarter? | Line chart, two lines | Five quarters in order, two series to compare, and the interest is the movement between quarters. A line shows slope; bars would hide the crossing in Q3 2024. The vertical axis starts at 45% and the chart says so, because a zero-based axis would squeeze the values, which run from 46.1% to 63.0%, into 17% of the height. |
| How many nights did guests stay on average? | Line chart, two lines, zero-based axis | The same shape of question as occupancy, so the same chart, so a reader learns one pattern. Nights are a count with a natural zero, so this axis starts at zero. |
| How many people worked in tourism, and how many of them were Saudi? | Horizontal stacked bars | The total and its two parts both matter, and the quarters are few. Stacked bars start at zero, so lengths compare honestly. The Saudi part sits at the start edge, where its length can be compared across quarters. Time runs down the page, which leaves room for labels on a phone. |
| What share of tourism employees were Saudi in each quarter? | Horizontal 100 percent bars | A share of a whole, repeated for five quarters. A pie shows one whole; five pies cannot be compared by angle. Bars on one 0 to 100 scale can. |
| Which groups of employees grew and which shrank? | Horizontal diverging bars | Three groups, one signed change each. Bars on a common zero line show both direction and size. They are labelled with the sign as well, because direction must not depend on position alone. |

I did not use a pie chart. The only share question here is the Saudi share over time, and bars answer that better.

## The direction of time in the Arabic page

In the Arabic page the first quarter is on the right and the latest on the left, the value axis sits on the right, and horizontal bars start at the right edge. Arrow keys follow the picture: ArrowLeft goes to the next quarter.

Why: Arabic readers scan a line from the right, so the start of the series belongs where reading starts. A time axis that ran left to right under right-to-left text would make the picture read against the sentence above it. The numbers themselves keep their own direction, because digits run left to right inside Arabic text in either digit style.

This is a design decision and not a tested fact. Charts in Arabic publications are not all drawn this way, and I did not ask any Arabic reader which they expect. The decision is one constant in how the chart code converts positions (`px` in `src/charts.js`), and `tests/charts.test.js` checks both directions, so reversing it later is a small change.

## Source and limits

Source: General Authority for Statistics, Saudi Arabia, "Tourism Establishments Statistics - Q1 of 2025". Retrieved 14 October 2026. The official document endpoint timed out. Values were checked against a mirror of the GASTAT publication, including its charts. The mirror is not the publisher.

Scope: National aggregates, Q1 2024 to Q1 2025. Historical study, not a current market forecast. Method: Manual transcription of Figures 1, 3 and 4. Reconcile the CSV against the cited figures before refreshing.

The limits, copied from the notes of the tourism analysis project (`data/reference/` and `data/DICTIONARY.md`):

- This national series cannot identify demand in a particular city or explain the difference between hotel and apartment occupancy.
- Employment is a quarterly stock and must not be summed across quarters.
- Occupancy is already a published percentage, so taking an unweighted average does not recover national occupied room nights.
- No causal claim, forecast or significance test is supported by this sample.
- The data contains 5 quarterly observations.
- A difference between occupancy percentages is reported in percentage points.
- They are aggregate published measures, not guest-level records.
- The publication’s Figure 3 heading says 2023-2024, but its axis labels are Q1 2024 to Q1 2025. The CSV follows the axis labels. The two hotel stay values at the start of the series were checked visually, because text extraction can reorder chart labels.
- More recent GASTAT releases exist; this is a bounded historical comparison.
- These are national aggregate figures, not a count of job vacancies.

Two things about the source that I want to repeat in plain words. The values were transcribed by hand from a mirror of the publication, not from the publisher's own file, because the official endpoint timed out when that project was built. And this project does not claim to hold the latest release.

## What this project is not

- The Arabic text was written for this project. A fluent Arabic reader has not reviewed it. Terms such as the name for serviced apartments, the "Western" and "Arabic" digit names and the percentage-point wording are my choices.
- No screen reader was used and no person tested the dashboard. The accessibility record lists what was measured by script.
- It uses five quarters of one national series. It says nothing about a city, a facility or a job vacancy.

