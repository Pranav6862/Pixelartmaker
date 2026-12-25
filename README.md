[![Pixel Art Maker — turn an image into pixel art, preview it as a rotatable 3D model, and export PNG, SVG or code. Everything runs in your browser.](docs/readme/banner.svg)](https://pixelartmaker.pages.dev/)

### Turn a photo into pixel art, spin it as a 3D model, and carry it into any other tool — in your browser.

[![Live site](https://img.shields.io/badge/live-pixelartmaker.pages.dev-38c7d5?style=flat-square)](https://pixelartmaker.pages.dev/)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-0b0f0e?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Static export](https://img.shields.io/badge/deploy-static%20export-3ddc97?style=flat-square)](#architecture)
![No uploads](https://img.shields.io/badge/images-never%20uploaded-38c7d5?style=flat-square)
[![GitHub Pages fallback](https://github.com/Pranav6862/Pixelartmaker/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/Pranav6862/Pixelartmaker/actions/workflows/deploy-pages.yml)

[**Live site**](https://pixelartmaker.pages.dev/) · [**Open the editor**](https://pixelartmaker.pages.dev/pixel-art-editor) · [**All tools**](https://pixelartmaker.pages.dev/image-compressor) · [**Guides**](https://pixelartmaker.pages.dev/guides) · [**Quick start**](#-quick-start) · [**Privacy**](#-privacy)

![Pixel Art Maker editor: the sample ginger cat pixelated at several pixel sizes, with the palette, dithering and export panels visible](docs/readme/demo.gif)

▲ Real capture — the pixel-size slider moving across the bundled sample. No mockups, no stock art.

## ✨ Why Pixel Art Maker

- 🖼️ **A real pixel engine, not a blur filter** — true grid reduction with palette limits, preset palettes and three dithering modes (off, Floyd–Steinberg, ordered Bayer).
- 🎛️ **Controls that stay out of the way** — pixel size, colour limit, contrast and background removal update the preview live, with original/result comparison and undo/redo.
- 🧊 **3D you can actually turn** — the pixel grid becomes a lit, rotatable solid as pixel blocks or a smooth surface, with wireframe and clay views, then exports as PNG, GLB, OBJ or STL.
- 🧰 **Fourteen tools on one site** — compress, resize, convert, crop, watermark, remove backgrounds, build favicons, compress video and PDF, and generate QR codes.
- 🧺 **Results follow you between tools** — save a result to the **Tray** and the next tool opens it without asking you to upload the file again.
- 🔒 **Nothing is uploaded** — every pixel is processed on your device; there is no upload endpoint to call.

## 🎬 See it

| | |
| --- | --- |
| [![The editor: sample photo pixelated with the control panel, canvas and export studio](docs/readme/editor.png)](docs/readme/editor.png) | [![A pixel-art cabin scene rendered as a rotatable 3D model](docs/readme/showcase-3d.jpg)](docs/readme/showcase-3d.jpg) |
| **Shape it** — grid, palette, dithering and comparison | **Turn it** — the same pixels as a lit 3D model |

[![The landing page: the hero, the pixel-sword artwork and the tool directory](docs/readme/home.png)](docs/readme/home.png)

▲ Every tool on the site is reachable from the landing page, not buried in a menu.

## 🧰 What you can do

| | |
| :-- | :-- |
| **Pixel engine** | Grid reduction, colour limits, preset and custom palettes, Floyd–Steinberg or ordered Bayer dithering, live original/result comparison |
| **Working canvas** | Zoom, undo/redo for settings and image changes, keyboard shortcuts (`Ctrl/⌘ Z`, `Ctrl/⌘ Shift Z`), drag-and-drop, paste, and a bundled sample to try |
| **3D preview** | Pixel blocks or smooth solid, wireframe and clay views, drag to rotate, spin and preset angles, depth-model estimate |
| **Exports** | PNG at 1×/2×/4×, alpha-preserving PNG, four-palette comparison sheet, SVG, and code for CSS, HTML Canvas, JavaScript, SVG, Python/Pillow and p5.js |
| **3D exports** | PNG render, GLB, OBJ and STL |
| **Image tools** | Compress to a target size, resize, convert between JPG, PNG, WebP, AVIF and HEIC, crop, watermark, remove a watermark, remove a background, build favicons, size photos and signatures |
| **The Tray** | Save any result and open it in another tool without re-uploading; kept in this browser only, with a one-click clear |
| **Limits** | 20 MB per file and a 40-megapixel decode limit, so a huge image cannot freeze the tab |

## 🖼️ The tool suite

Every tool runs entirely in the browser. The size and format pages are presets of the same engines, pre-configured so the common case is one click.

| Tool | What it is for |
| :-- | :-- |
| [**Pixel art editor**](https://pixelartmaker.pages.dev/pixel-art-editor) | Photo to pixel art, with 3D preview and every export |
| [**3D pixel art**](https://pixelartmaker.pages.dev/3d-pixel-art) | The rotatable model, on its own page |
| [**Image compressor**](https://pixelartmaker.pages.dev/image-compressor) | Quality or exact target size; batch queue |
| [**Image resizer**](https://pixelartmaker.pages.dev/image-resizer) | Dimensions, percentage or a size ceiling |
| [**Image converter**](https://pixelartmaker.pages.dev/image-converter) | JPG, PNG, WebP, AVIF, HEIC, GIF, BMP, plus SVG tracing |
| [**Image cropper**](https://pixelartmaker.pages.dev/image-cropper) | Pixel coordinates, rotation and flip |
| [**Watermark image**](https://pixelartmaker.pages.dev/image-watermark) | Add text or image watermarks |
| [**Watermark remover**](https://pixelartmaker.pages.dev/watermark-remover) | Replace an unwanted mark with surrounding detail |
| [**Background remover**](https://pixelartmaker.pages.dev/background-remover) | Fast local cutout, or an on-device AI model for hair and fine edges |
| [**Photo & signature resizer**](https://pixelartmaker.pages.dev/photo-signature-resizer) | The exact pixel and KB ranges forms ask for |
| [**Favicon maker**](https://pixelartmaker.pages.dev/favicon-maker) | A full icon set, downloaded as a zip |
| [**Video compressor**](https://pixelartmaker.pages.dev/video-compressor) | Beta — local transcoding via ffmpeg.wasm |
| [**PDF tools**](https://pixelartmaker.pages.dev/pdf-compressor) | Compress, merge, split, convert to images, build from images |
| [**QR code generator**](https://pixelartmaker.pages.dev/qr-code-generator) | Downloadable QR codes |

Presets: [`/compress-image-to-50kb`](https://pixelartmaker.pages.dev/compress-image-to-50kb) · [100KB](https://pixelartmaker.pages.dev/compress-image-to-100kb) · [200KB](https://pixelartmaker.pages.dev/compress-image-to-200kb) · [500KB](https://pixelartmaker.pages.dev/compress-image-to-500kb) · [HEIC to JPG](https://pixelartmaker.pages.dev/heic-to-jpg) · [AVIF to JPG](https://pixelartmaker.pages.dev/avif-to-jpg) · [JPG to PNG](https://pixelartmaker.pages.dev/jpg-to-png) · [PNG to JPG](https://pixelartmaker.pages.dev/png-to-jpg) · [PNG to WebP](https://pixelartmaker.pages.dev/png-to-webp) · [WebP to PNG](https://pixelartmaker.pages.dev/webp-to-png)

## 🚀 Quick start

Node.js **20.9 or newer** (a Next.js 16 requirement) and npm.

```bash
git clone https://github.com/Pranav6862/Pixelartmaker.git
cd Pixelartmaker
npm install
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)**.

The 3D background-removal model is fetched once by `postinstall` and cached; the site works without it, and the editor falls back to the fast local cutout.

## 🧪 Checks

```bash
npm run verify   # conversion pipeline, 3D geometry, PDF, image formats, export output
npm run build    # production build and static export
npm start        # serve the production build on port 3000
```

`npm run lint` is the TypeScript check (`tsc --noEmit`).

Optional browser tests (install Chromium once):

```bash
npx playwright install chromium
npm run test:e2e
```

## ⚙️ Environment variables

Copy `.env.example` to `.env.local` and replace the example values before a public deployment.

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

## 🔒 Privacy

There is no upload endpoint. Source images are read in the browser, processed in the browser, and discarded when the page closes.

The one exception is deliberate and visible: images you choose to **Save to Tray** are stored in IndexedDB on your own device so that another tool can reuse them. That copy never leaves the browser, it holds at most 12 images, and **Clear all** in the Tray removes it immediately.

Theme preference is kept in `localStorage`. Analytics and ads stay off until their environment variables are set, and ads additionally require consent. `SECURITY.md` covers private vulnerability reporting.

## 📐 Export notes

Honest limits, so nothing surprises you after the download.

- Images are processed at their source dimensions up to a 2,048-pixel longest side.
- Transparent PNG preserves transparency that already exists in the input; it does not remove an opaque background.
- The 2 × 2 palette sheet compares four palette treatments. It is not an animation atlas.
- Compact SVGs use vector pixel shapes. Above 40,000 cells the SVG embeds the PNG output to keep the file manageable.
- Python/Pillow code recreates a similar conversion; different libraries may produce slightly different pixels.
- The video compressor is labelled beta because local ffmpeg.wasm transcoding is slow on long clips.

## 🏗️ Architecture

A Next.js App Router site exported as static HTML — there is no server and no API route.

- `app/`: pages, metadata, sitemap, robots and optional `ads.txt`
- `components/editor/`: image workspace, controls, history and exports
- `components/marketing/`: landing page presentation
- `components/tools/`: the image, PDF, video and QR tools
- `components/shared/`: navigation, Tray, theme toggle and footer
- `lib/pixel-art.ts`: the client-side palette and pixel conversion pipeline
- `lib/tray-store.ts`: the IndexedDB Tray
- `styles/globals.css`: responsive styling and theme tokens

Keeping the files local improves privacy and removes server upload and storage costs. Server-side processing, user accounts or cloud projects would need the privacy policy, security model and API architecture updated first.

## 🔐 Security and secrets

- Never commit `.env.local` or any file with real credentials. Only `.env.example` (empty placeholders) is tracked; `.env*` is git-ignored except for `.env.example`.
- If a secret is ever committed or shared, revoke or rotate it at the provider first — deleting the file from Git alone does not un-expose it.
- Dependencies are pinned in `package-lock.json`. Run `npm audit` before releases; Dependabot proposes weekly npm updates.

See [`SECURITY.md`](./SECURITY.md) for private vulnerability reporting. Please do not open public issues for undisclosed vulnerabilities.

## 📊 Tool usage statistics

<!-- TOOL_USAGE_STATS:START -->
The aggregate counter is being prepared; no Cloudflare D1 totals are available yet, so no figures are published here. Once the counter is deployed and its GitHub Actions variables are configured, the daily workflow will publish the live totals in this section. Only successful completed tool batches are counted; uploaded content and visitor identifiers are never sent.
<!-- TOOL_USAGE_STATS:END -->

## Before a public deployment

The legal pages are starter templates and should be reviewed for the real operator and jurisdiction before launch.

## Credits

Bundled third-party images are listed in [`CREDITS.md`](./CREDITS.md). The README banner and demo capture are generated from the running app by `scripts/make-readme-banner.cjs`. Everything else ships with the project.

## License

No open-source license is granted for the code yet — all rights reserved until one is chosen. Nothing in this repository permits copying or redistributing the site code.
