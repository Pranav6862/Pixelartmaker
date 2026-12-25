# Profile kit

Everything needed to make `github.com/Pranav6862` look like the profiles you liked — a pixel banner, a self-hosted contribution card, and a template README.

Nothing here runs on your profile page. The profile shows one file (`README.md`) and the images it points at; the Python runs in GitHub Actions and commits a new SVG on a schedule.

```
profile-kit/
├── PROFILE-README.md            ← copy to the profile repo as README.md
├── assets/
│   ├── banner.svg               ← generated, 1200×300
│   └── stats.svg                ← generated, demo numbers
├── scripts/
│   ├── make-banner.cjs          ← edit NAME / TAGLINE, then run it
│   └── generate-stats-svg.py    ← the contribution card
└── workflows/
    └── stats.yml                ← copy to .github/workflows/
```

## Set it up

**1. Create the special repo.** <https://github.com/new> → name it exactly `Pranav6862` → **Public** → tick *Add a README file* → Create. GitHub confirms with a green *"You found a secret!"* banner. Without a repo named exactly after your account, none of this appears anywhere.

**2. Copy the files in.** The profile repo should end up as:

```
Pranav6862/                     ← repo named after your account
├── README.md                   ← from PROFILE-README.md
├── assets/banner.svg
├── assets/stats.svg
├── scripts/make-banner.cjs
├── scripts/generate-stats-svg.py
└── .github/workflows/stats.yml ← from workflows/stats.yml
```

**3. Allow the bot to commit.** Settings → Actions → General → Workflow permissions → **Read and write**. This is the step people miss; without it the workflow runs, produces the card, then fails to push it.

> **`assets/stats.svg` in this kit contains demo numbers** so you can preview the design. Until step 4 runs, your profile would display those fictional figures — run the workflow before you share the link.

**4. Run it once by hand.** Actions tab → *Update profile stats card* → **Run workflow**. Check the commit appears and `assets/stats.svg` changes.

**5. Refresh your profile.** It can lag a minute or two behind.

## Editing the banner

Open `scripts/make-banner.cjs`, change the two constants at the top, run it:

```bash
node scripts/make-banner.cjs
```

```js
const NAME = "PRANAV";
const TAGLINE = "PIXEL ART · IMAGE TOOLS · IN THE BROWSER";
```

The wordmark is drawn as real pixel blocks from a 5×7 font, so there is no web font to load and it renders identically on GitHub, in a preview and offline. To use a letter that is not in the `FONT` table it will throw with a clear message — add the glyph, or change the name.

Colours live at the top of `generate-stats-svg.py` (`ACCENT`, `BACK`, `EDGE`…) and in the gradient stops of the banner. They are the site's palette: charcoal `#0b0f0e`, cyan `#38c7d5`, emerald `#3ddc97`.

## How the card gets its numbers

GitHub has no unauthenticated API for the contribution calendar, so the script reads the public calendar HTML one year at a time and pairs each cell's `data-date` with its `<tool-tip>` text (`"3 contributions on …"` or `"No contributions on …"`).

Two deliberate differences from the version you were looking at:

- **It fails loudly.** If a year parses to zero days, it exits with an error instead of writing a card of zeros. A broken image gets noticed; a quietly wrong one does not.
- **It renders without animations.** Text is never hidden with inline `opacity: 0`; the fade-in uses `animation-fill-mode: both`, so a renderer that ignores CSS still shows every number. `prefers-reduced-motion` lands on the final frame.

Preview the design with fictional numbers, no network needed:

```bash
python3 scripts/generate-stats-svg.py --demo
```

## Things that will bite you

| Symptom | Cause |
| --- | --- |
| Nothing on your profile | Repo name does not match your username exactly, or the repo is private |
| Workflow fails at `git push` | Workflow permissions are still *Read repository contents* |
| Card shows zeros | GitHub changed the calendar markup — the script should now refuse to write, so check the Actions log |
| Card is stale | Scheduled runs are best-effort; trigger it manually |
| Private contributions missing | Enable *Include private contributions on my profile* in your profile settings |
| Commit noise | The workflow already skips empty commits with `git diff --cached --quiet` |

## What is deliberately left out

The contribution snake. It is a decorative action that needs its own schedule, its own branch and its own failure mode, and it duplicates what the stats card already tells you in numbers. If you want it anyway, `Platane/snk` is the action — generate two SVGs (light and dark), push them to an `output` branch, and pick between them with `<picture>` and `prefers-color-scheme`.
