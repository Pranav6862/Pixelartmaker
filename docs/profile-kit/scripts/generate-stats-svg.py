#!/usr/bin/env python3
"""Write assets/stats.svg — a contributions card for a GitHub profile README.

Standard library only, so a GitHub Actions runner can execute it with no
install step.

    python3 scripts/generate-stats-svg.py YOUR_USERNAME
    python3 scripts/generate-stats-svg.py --demo      # fictional numbers, for previewing

How it gets the numbers
-----------------------
GitHub has no public, unauthenticated API for the contribution calendar, but the
profile's own calendar page is public HTML. This script fetches one year at a
time and reads two things per day: the cell's `data-date`, and the matching
`<tool-tip>` text, which reads either "No contributions on …" or
"3 contributions on …".

If GitHub ever changes that markup this script *fails loudly* rather than
publishing a card full of zeros — a broken image is easier to notice than a
quietly wrong one.
"""

import datetime
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

# --------------------------------------------------------------------------
# Look
# --------------------------------------------------------------------------
INK = "#f2f6f3"        # numbers
CREAM = "#b9c6c0"      # labels
DIM = "#7e968d"        # date ranges
ACCENT = "#38c7d5"     # cyan
ACCENT_2 = "#3ddc97"   # emerald
BACK = "#0b0f0e"       # page background
EDGE = "#23342e"       # card border
RULE = "#1b2b26"       # column dividers

START_YEAR = 2020
USER_AGENT = "profile-stats-card/1.0 (+https://github.com)"
REQUEST_TIMEOUT = 20


# --------------------------------------------------------------------------
# Collect
# --------------------------------------------------------------------------
def fetch_year(owner: str, year: int) -> str:
    url = (
        f"https://github.com/users/{owner}/contributions"
        f"?from={year}-01-01&to={year}-12-31"
    )
    last_error: Exception | None = None
    for attempt in range(3):
        try:
            request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT) as response:
                return response.read().decode("utf-8", "replace")
        except (urllib.error.URLError, TimeoutError) as error:  # noqa: UP041
            last_error = error
            time.sleep(2 * (attempt + 1))
    raise SystemExit(f"Could not fetch {year}: {last_error}")


def parse_year(html: str) -> dict[str, int]:
    """Map ISO date -> contribution count for one calendar page."""
    ids: dict[str, str] = {}
    for chunk in re.split(r"<td", html)[1:]:
        cell_id = re.search(r'id="(contribution-day-component-[^"]+)"', chunk)
        cell_date = re.search(r'data-date="(\d{4}-\d{2}-\d{2})"', chunk)
        if cell_id and cell_date:
            ids[cell_id.group(1)] = cell_date.group(1)

    days: dict[str, int] = {}
    for match in re.finditer(
        r'<tool-tip[^>]*for="(contribution-day-component-[^"]+)"[^>]*>(.*?)</tool-tip>',
        html,
        re.DOTALL,
    ):
        date = ids.get(match.group(1))
        if not date:
            continue
        text = re.sub(r"<[^>]+>", "", match.group(2)).strip()
        count = re.match(r"(\d+)", text)
        days[date] = int(count.group(1)) if count else 0
    return days


def collect(owner: str) -> dict[str, int]:
    today = datetime.date.today()
    year_map: dict[str, int] = {}
    for year in range(START_YEAR, today.year + 1):
        parsed = parse_year(fetch_year(owner, year))
        if not parsed:
            raise SystemExit(
                f"Parsed 0 days for {year}. GitHub has probably changed the calendar "
                "markup; update parse_year() before trusting this card."
            )
        year_map.update(parsed)

    if not year_map:
        raise SystemExit("Parsed 0 contribution days in total — refusing to write a card of zeros.")
    return year_map


# --------------------------------------------------------------------------
# Streaks
# --------------------------------------------------------------------------
def streaks(days: dict[str, int], today: datetime.date) -> dict[str, object]:
    dates = sorted(d for d in days if d <= today.isoformat())
    total = sum(days[d] for d in dates)

    longest = 0
    longest_span = ("", "")
    run = 0
    run_start = ""
    for date in dates:
        if days[date] > 0:
            if run == 0:
                run_start = date
            run += 1
            if run > longest:
                longest = run
                longest_span = (run_start, date)
        else:
            run = 0

    # Today with no commits yet should not break a live streak, so start at the
    # most recent day that has any activity on or before today.
    index = len(dates) - 1
    while index >= 0 and days[dates[index]] == 0:
        index -= 1
    current = 0
    current_span = ("", "")
    if index >= 0:
        end = dates[index]
        start = end
        while index >= 0 and days[dates[index]] > 0:
            start = dates[index]
            current += 1
            index -= 1
        current_span = (start, end)

    first_active = next((d for d in dates if days[d] > 0), "")
    return {
        "total": total,
        "first_active": first_active,
        "longest": longest,
        "longest_span": longest_span,
        "current": current,
        "current_span": current_span,
    }


def short(iso: str) -> str:
    if not iso:
        return ""
    return datetime.date.fromisoformat(iso).strftime("%b %-d")


def full(iso: str) -> str:
    if not iso:
        return ""
    return datetime.date.fromisoformat(iso).strftime("%b %-d, %Y")


# --------------------------------------------------------------------------
# Draw
# --------------------------------------------------------------------------
def render(stats: dict[str, object]) -> str:
    total = int(stats["total"])
    current = int(stats["current"])
    longest = int(stats["longest"])
    total_range = (
        f"{full(str(stats['first_active']))} - Present" if stats["first_active"] else "Present"
    )
    current_span = stats["current_span"]
    longest_span = stats["longest_span"]
    current_range = (
        f"{short(current_span[0])} - {short(current_span[1])}" if current else "No active streak"
    )
    longest_range = f"{short(longest_span[0])} - {short(longest_span[1])}" if longest else "-"

    font = '"Segoe UI", Ubuntu, -apple-system, sans-serif'

    def text(x, y, value, size, fill, weight=400, anchor="middle", delay=0.6):
        return (
            f"<text x='{x}' y='{y}' text-anchor='{anchor}' fill='{fill}' "
            f"font-family='{font}' font-weight='{weight}' font-size='{size}px' "
            f"style='animation:fadein .5s linear both {delay}s'>{value}</text>"
        )

    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 495 195" width="495" height="195" role="img" aria-label="Contribution stats: {total} total, current streak {current}, longest streak {longest}">
  <style>
    @keyframes fadein {{ from {{ opacity: 0 }} to {{ opacity: 1 }} }}
    @keyframes pop {{ 0% {{ font-size: 3px; opacity: .2 }} 80% {{ font-size: 34px; opacity: 1 }} 100% {{ font-size: 28px; opacity: 1 }} }}
    @media (prefers-reduced-motion: reduce) {{
      text, circle, g {{ animation: none !important; opacity: 1 !important }}
    }}
  </style>
  <defs>
    <clipPath id="card"><rect width="495" height="195" rx="10"/></clipPath>
    <mask id="ring-gap">
      <rect width="495" height="195" fill="white"/>
      <ellipse cx="247.5" cy="26" rx="11" ry="12" fill="black"/>
    </mask>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="{ACCENT}"/>
      <stop offset="100%" stop-color="{ACCENT_2}"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#card)">
    <rect width="495" height="195" fill="{BACK}"/>
    <rect x="0.5" y="0.5" width="494" height="194" rx="10" fill="none" stroke="{EDGE}"/>
    <rect x="0" y="0" width="495" height="2" fill="url(#accent)"/>
    <line x1="165" y1="26" x2="165" y2="170" stroke="{RULE}"/>
    <line x1="330" y1="26" x2="330" y2="170" stroke="{RULE}"/>

    {text(82.5, 80, f"{total:,}", 28, INK, 700, delay=0.3)}
    {text(82.5, 100, "Total contributions", 13, CREAM, delay=0.4)}
    {text(82.5, 122, total_range, 11, DIM, delay=0.5)}

    <g mask="url(#ring-gap)">
      <circle cx="247.5" cy="62" r="28" fill="none" stroke="{ACCENT}" stroke-width="5"
              style="animation:fadein .5s linear both .2s"/>
    </g>
    <g transform="translate(247.5,16)" style="animation:fadein .5s linear both .4s">
      <path d="M 1.5 0.67 C 1.5 0.67 2.24 3.32 2.24 5.47 C 2.24 7.53 0.89 9.2 -1.17 9.2 C -3.23 9.2 -4.79 7.53 -4.79 5.47 L -4.76 5.11 C -6.78 7.51 -8 10.62 -8 13.99 C -8 18.41 -4.42 22 0 22 C 4.42 22 8 18.41 8 13.99 C 8 8.6 5.41 3.79 1.5 0.67 Z M -0.29 19 C -2.07 19 -3.51 17.6 -3.51 15.86 C -3.51 14.24 -2.46 13.1 -0.7 12.74 C 1.07 12.38 2.9 11.53 3.92 10.16 C 4.31 11.45 4.51 12.81 4.51 14.2 C 4.51 16.85 2.36 19 -0.29 19 Z" fill="{ACCENT}"/>
    </g>
    <text x="247.5" y="80" text-anchor="middle" fill="{INK}" font-family='{font}' font-weight="700"
          font-size="28px" style="animation:pop .6s linear both">{current}</text>
    {text(247.5, 110, "Current streak", 13, CREAM, 700, delay=0.6)}
    {text(247.5, 132, current_range, 11, DIM, delay=0.7)}

    {text(412.5, 80, f"{longest}", 28, INK, 700, delay=0.8)}
    {text(412.5, 100, "Longest streak", 13, CREAM, delay=0.9)}
    {text(412.5, 122, longest_range, 11, DIM, delay=1.0)}
  </g>
</svg>
"""


def main() -> None:
    if len(sys.argv) > 1 and sys.argv[1] == "--demo":
        today = datetime.date.today()
        stats = {
            "total": 1284,
            "first_active": "2024-03-11",
            "longest": 23,
            "longest_span": ("2025-06-02", "2025-06-24"),
            "current": 4,
            "current_span": (str(today - datetime.timedelta(days=3)), str(today)),
        }
        label = "demo"
    else:
        owner = sys.argv[1] if len(sys.argv) > 1 else None
        if not owner:
            raise SystemExit("Usage: generate-stats-svg.py <username>  |  --demo")
        stats = streaks(collect(owner), datetime.date.today())
        label = owner

    svg = render(stats)
    out = Path(__file__).resolve().parents[1] / "assets" / "stats.svg"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(svg, encoding="utf-8")
    print(
        f"{label}: wrote {out} — total {stats['total']:,}, "
        f"current {stats['current']}, longest {stats['longest']}"
    )


if __name__ == "__main__":
    main()
