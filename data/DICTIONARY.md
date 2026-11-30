# Tourism data dictionary

The grain is one quarter for Saudi Arabia as a whole. Occupancy and average stay cover licensed tourist hospitality facilities in the cited GASTAT publication. They are aggregate published measures, not guest-level records.

| Column | Meaning | Unit |
| --- | --- | --- |
| quarter | Observation quarter, formatted YYYY-Qn | Quarter |
| hotel_occupancy_pct | Published hotel room occupancy | Percentage, 0 to 100 |
| apartment_occupancy_pct | Published serviced-apartment and other hospitality facility room occupancy | Percentage, 0 to 100 |
| hotel_stay_nights | Average stay in hotels | Nights |
| apartment_stay_nights | Average stay in serviced apartments and other hospitality facilities | Nights |
| saudi_employees | Saudi employees in tourism activities | People |
| non_saudi_employees | Non-Saudi employees in tourism activities | People |
| total_employees | Derived sum of the two employee columns | People |
| saudi_share_pct | Derived Saudi employees divided by total employees, times 100 | Percentage |

The last two fields are derived in `analysis.py` and appear in `outputs/quarterly.csv`. Source rows contain no missing values. An unavailable future value should remain missing and must not be replaced by zero. The current loader rejects blank numeric cells rather than silently filling them.

The publication's Figure 3 heading says 2023-2024, but its axis labels are Q1 2024 to Q1 2025. The CSV follows the axis labels. Hotel stay in Q1 2024 is 4.1 nights and Q2 2024 is 5.2 nights. These values were checked visually because text extraction can reorder chart labels.
