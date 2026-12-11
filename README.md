# Pixel Art Maker

[![GitHub Pages fallback deployment](https://github.com/Pranav6862/Pixelartmaker/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/Pranav6862/Pixelartmaker/actions/workflows/deploy-pages.yml)

Pixel Art Maker is a free pixel art toolkit in the browser. Drop in a picture, tune the pixel grid and palette, compare the source and result, then export PNG, SVG, palette sheets or code — or turn the result into a rotatable 3D pixel model. Image processing runs entirely in your browser — nothing is uploaded to a server.

**[Live website](https://pixelartmaker.pages.dev/)** · **[Open the editor](https://pixelartmaker.pages.dev/dashboard)** · **[Guides](https://pixelartmaker.pages.dev/guides)** · [GitHub Pages fallback](https://pranav6862.github.io/Pixelartmaker/)

![Pixel Art Maker 3D pixel preview — the pixel grid as a lit, rotatable solid](public/examples/showcase-3d.png)

## Features

- Drag-and-drop and file-picker image input (20 MB file limit; 40-megapixel decode limit)
- Browser-side pixelation, palette reduction, preset palettes and dithering (off, Floyd–Steinberg, Bayer pattern)
- Background removal (beta) with a one-click toggle
- Pixel-size and color-limit controls with live preview
- Original/result comparison, zoom, responsive editor and dark/light theme
- Two pixel forms in 3D — pixel blocks and a smooth solid — with wireframe and clay views
- Undo/redo for settings and image changes; keyboard shortcuts: `Ctrl/⌘ Z` and `Ctrl/⌘ Shift Z`
- PNG, alpha-preserving PNG, four-palette comparison sheet and SVG export; the 3D preview downloads as PNG, GLB, OBJ and STL
- Code snippets for CSS, HTML Canvas, JavaScript, SVG, Python/Pillow and p5.js, with copy/download actions

### Export notes

- Images are processed at their source dimensions up to a 2,048-pixel longest side.
- Transparent PNG preserves transparency that already exists in the input; it does not remove an opaque background.
- The 2 × 2 palette sheet compares four palette treatments. It is not an animation atlas.
- Compact SVGs use vector pixel shapes. For a grid above 40,000 cells, the SVG embeds the PNG output to keep the file manageable.
- Python/Pillow code recreates a similar conversion; different libraries may produce slightly different pixels.

## Guides

- [Draw, animate, or convert?](https://pixelartmaker.pages.dev/guides/draw-animate-or-convert) — choosing the right pixel art approach for your project
- [Turn a photo into pixel art](https://pixelartmaker.pages.dev/guides/photo-to-pixel-art) — workflow, checklist and best settings for common projects
- [Pixel art color palettes](https://pixelartmaker.pages.dev/guides/pixel-art-color-palettes) — choosing and limiting colors
- [Floyd–Steinberg dithering explained](https://pixelartmaker.pages.dev/guides/floyd-steinberg-dithering) — when dithering helps and when it hurts
- [Pixel art export sizes and formats](https://pixelartmaker.pages.dev/guides/pixel-art-export-sizes) — PNG, SVG and code exports

## Privacy

Image processing runs locally in the browser with no upload API. Source images never leave your device and are discarded when the page closes. The only browser storage is the theme preference in `localStorage`. Ads load only after AdSense approval plus consent setup.

## Run locally

### Requirements

- Node.js **20.9 or newer** (Next.js 16 requirement)
- npm

### Install and start

```bash
cd Pixelartmaker
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Production checks and run:

```bash
npm run lint       # TypeScript check
npm run verify     # Conversion pipeline, 3D and export-output checks
npm run build      # Optimized Next.js production build
npm start          # Start the production build on port 3000
```

Optional browser-based smoke tests (install Chromium once):

```bash
npx playwright install chromium
npm run test:e2e
```

## Environment variables

Copy `.env.example` to `.env.local` and replace the example values before a public deployment:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Your real HTTPS canonical site URL. Enables the public sitemap and allows indexing. Without it, the preview is intentionally noindex and `robots.txt` disallows crawling. |
| `NEXT_PUBLIC_BASE_PATH` | Sub-path the site is served from. The GitHub Pages fallback needs `/Pixelartmaker`; root-domain hosts (for example a `*.pages.dev` address) leave it empty. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Monitored email shown on `/contact`. |
| `NEXT_PUBLIC_ADSENSE_CLIENT` | AdSense client ID, only after Google approves the site. |
| `NEXT_PUBLIC_ADSENSE_SLOT_LANDING` | Approved landing-page ad slot. |
| `NEXT_PUBLIC_ADSENSE_SLOT_GUIDE` | Approved guide-page ad slot. |
| `NEXT_PUBLIC_ADSENSE_SLOT_STUDIO` | Approved editor banner slot, rendered below the workspace. |
| `NEXT_PUBLIC_ADSENSE_SLOT_TOOL` | Approved image/PDF tool banner slot, rendered below the complete workspace. |
| `NEXT_PUBLIC_ADS_ENABLED` | Master ad switch. Ads render only when this is `true`, a client ID is set and consent is ready. Leave unset. |
| `NEXT_PUBLIC_GA4_ID` | Optional analytics measurement ID. Analytics stay off while unset. |
| `NEXT_PUBLIC_CF_BEACON_TOKEN` | Optional web-analytics beacon token. Off while unset. |
| `ADSENSE_PUBLISHER_ID` | Optional public publisher ID override for `/ads.txt`; defaults to the ID used by the AdSense verification tag. This does not enable ads. |
| `NEXT_PUBLIC_ADSENSE_CONSENT_READY` | Keep `false` until a suitable consent platform is installed and configured. For regions where Google requires it, use a Google-certified CMP before enabling ads. |

The public AdSense publisher ID used for site verification is in the page metadata; slot IDs and ad delivery remain disabled by default. Ad approval and search traffic are not guaranteed. A temporary workspace preview is not a substitute for a stable, owner-controlled domain.

## Security and secrets

- Never commit `.env.local` or any file with real credentials. Only `.env.example` (empty placeholders) is tracked; `.env*` is git-ignored except for `.env.example`.
- If a secret is ever committed or shared, revoke/rotate it at the provider first — deleting the file from Git alone does not un-expose it.
- Dependencies are pinned in `package-lock.json`. Run `npm audit` before releases; Dependabot proposes weekly npm updates.

See [`SECURITY.md`](./SECURITY.md) for private vulnerability reporting.

## Architecture

- `app/`: Next.js App Router pages, metadata, sitemap/robots and optional `ads.txt`
- `components/editor/`: image workspace, controls, history and exports
- `components/marketing/`: landing page presentation
- `components/ads/`: optional, environment-gated ad slot
- `components/shared/`: navigation, theme toggle and footer
- `lib/pixel-art.ts`: client-side palette and pixel conversion pipeline
- `styles/globals.css`: responsive styling and theme tokens

The current product intentionally has no image-processing API: keeping the files local improves privacy and removes server upload/storage costs. If server-side processing, user accounts or cloud projects are added later, the privacy policy, security model and API architecture must be updated first.

## Before a public deployment

The legal pages are starter templates and should be reviewed for the real operator and jurisdiction before launch.

## Reporting problems

See [`SECURITY.md`](./SECURITY.md) for private vulnerability reporting. Please do not open public issues for undisclosed vulnerabilities.

## Credits

Bundled third-party images are listed in [`CREDITS.md`](./CREDITS.md). Everything else ships with the project.

## License

No open-source license is granted for the code yet — all rights reserved until one is chosen. Nothing in this repository permits copying or redistributing the site code.

<!-- TOOL_USAGE_STATS:START -->
## Tool Usage Statistics

The aggregate counter is being prepared; no Cloudflare D1 totals are available yet, so no figures are published here. Once the counter is deployed and its GitHub Actions variables are configured, the daily workflow will publish the live totals in this section. Only successful completed tool batches are counted; uploaded content and visitor identifiers are never sent.
<!-- TOOL_USAGE_STATS:END -->
