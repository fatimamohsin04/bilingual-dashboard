"""Known answers for the dashboard's helper functions, computed without any of
the dashboard's JavaScript.

Python 3 only, standard library only (csv, decimal, fractions, json).
Run:  python tests/known_answers.py
It reads data/tourism.csv and writes tests/known-answers.json. The output has
no dates, so a second run writes the same bytes.

Every figure is computed in exact arithmetic: decimal.Decimal for the
percentages, fractions.Fraction for the counts, converted to a Decimal with 15
decimal places at the end. The contrast ratios use their own implementation of
the WCAG 2.2 formula.
"""
import csv
import json
from decimal import Decimal, getcontext, ROUND_HALF_UP
from fractions import Fraction
from pathlib import Path

getcontext().prec = 40

ROOT = Path(__file__).resolve().parent.parent


def as_text(value, places=15):
    """A Fraction or Decimal as a decimal string with a fixed number of places."""
    if isinstance(value, Fraction):
        value = Decimal(value.numerator) / Decimal(value.denominator)
    quantum = Decimal(1).scaleb(-places)
    return str(value.quantize(quantum, rounding=ROUND_HALF_UP))


def read_rows():
    with (ROOT / "data" / "tourism.csv").open(encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle))


def srgb_channel(value):
    c = Fraction(value, 255)
    if c <= Fraction(4045, 100000):
        return c / Fraction(1292, 100)
    # (c + 0.055) / 1.055, raised to 2.4, with Decimal for the power
    base = (Decimal(c.numerator) / Decimal(c.denominator) + Decimal("0.055")) / Decimal("1.055")
    return Fraction(base ** Decimal("2.4"))


def luminance(hex_colour):
    h = hex_colour.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return (
        Fraction(2126, 10000) * srgb_channel(r)
        + Fraction(7152, 10000) * srgb_channel(g)
        + Fraction(722, 10000) * srgb_channel(b)
    )


def contrast(a, b):
    la, lb = luminance(a), luminance(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + Fraction(5, 100)) / (lo + Fraction(5, 100))


def main():
    rows = read_rows()
    first, last = rows[0], rows[-1]
    out = {"computedBy": "tests/known_answers.py (Python 3, decimal and fractions)", "quarters": [r["quarter"] for r in rows]}

    hotel = [Decimal(r["hotel_occupancy_pct"]) for r in rows]
    apartment = [Decimal(r["apartment_occupancy_pct"]) for r in rows]
    saudi = [int(r["saudi_employees"]) for r in rows]
    non_saudi = [int(r["non_saudi_employees"]) for r in rows]
    total = [a + b for a, b in zip(saudi, non_saudi)]

    out["percentagePoints"] = {
        "hotelFirstToLast": str(hotel[-1] - hotel[0]),
        "apartmentFirstToLast": str(apartment[-1] - apartment[0]),
        "hotelQuarterToQuarter": [str(hotel[i] - hotel[i - 1]) for i in range(1, len(hotel))],
    }
    share = [Fraction(s, t) * 100 for s, t in zip(saudi, total)]
    out["saudiSharePercent"] = [as_text(s) for s in share]
    out["nonSaudiSharePercent"] = [as_text(Fraction(n, t) * 100) for n, t in zip(non_saudi, total)]
    out["saudiSharePointChangeFirstToLast"] = as_text(share[-1] - share[0])
    out["saudiSharePointChangeRoundedTo2"] = str(
        (Decimal(share[-1].numerator) / Decimal(share[-1].denominator)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        - (Decimal(share[0].numerator) / Decimal(share[0].denominator)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    )
    out["totals"] = total
    out["employeeChange"] = {
        "total": total[-1] - total[0],
        "saudi": saudi[-1] - saudi[0],
        "nonSaudi": non_saudi[-1] - non_saudi[0],
    }
    out["employeePercentChange"] = {
        "total": as_text(Fraction(total[-1] - total[0], total[0]) * 100),
        "saudi": as_text(Fraction(saudi[-1] - saudi[0], saudi[0]) * 100),
        "nonSaudi": as_text(Fraction(non_saudi[-1] - non_saudi[0], non_saudi[0]) * 100),
    }
    out["contrast"] = {
        "blackOnWhite": as_text(contrast("#000000", "#ffffff"), 4),
        "whiteOnWhite": as_text(contrast("#ffffff", "#ffffff"), 4),
        "grey767676OnWhite": as_text(contrast("#767676", "#ffffff"), 4),
        "grey777777OnWhite": as_text(contrast("#777777", "#ffffff"), 4),
        "shortHexF00OnWhite": as_text(contrast("#ff0000", "#ffffff"), 4),
    }
    target = ROOT / "tests" / "known-answers.json"
    target.write_text(json.dumps(out, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    print("wrote", target.relative_to(ROOT))


if __name__ == "__main__":
    main()
