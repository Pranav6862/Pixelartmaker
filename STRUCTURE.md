# PixelForge: current architecture

```text
pixelforge/
├── app/
│   ├── page.tsx                         # SEO landing page, feature guide, FAQ + JSON-LD
│   ├── layout.tsx                       # Global metadata, theme tokens and CSS
│   ├── dashboard/page.tsx               # Interactive image editor route
│   ├── about/page.tsx                   # Product information
│   ├── contact/page.tsx                 # Operator contact (email is configurable)
│   ├── privacy/page.tsx                 # Current data handling and ad notes
│   ├── terms/page.tsx                   # Starter use terms
│   ├── guides/
│   │   ├── page.tsx                     # Guide index
│   │   ├── photo-to-pixel-art/page.tsx  # Practical conversion guide
│   │   ├── pixel-art-color-palettes/page.tsx
│   │   ├── floyd-steinberg-dithering/page.tsx
│   │   └── pixel-art-export-sizes/page.tsx
│   ├── ads.txt/route.ts                 # Optional AdSense seller record
│   ├── robots.ts                        # Disallows preview when no site URL is configured
│   ├── sitemap.ts                       # Public routes when NEXT_PUBLIC_SITE_URL is set
│   └── icon.svg                         # App icon
├── components/
│   ├── ads/AdSlot.tsx                   # Disabled unless IDs + consent readiness are configured
│   ├── editor/
│   │   ├── PixelForgeEditor.tsx         # Project state, save/open, history and shortcuts
│   │   ├── EditorCanvas.tsx             # Upload/drop, processing state, preview and comparison
│   │   ├── ControlPanel.tsx             # Pixel size, palette limit, palette and dithering
│   │   └── ExportPanel.tsx              # PNG, palette sheet, SVG and code downloads
│   ├── marketing/Hero.tsx               # Landing hero and interactive sample illustration
│   └── shared/                          # Navbar, theme toggle and footer
├── lib/pixel-art.ts                     # Median-cut, preset mapping, dithering and render pipeline
├── styles/globals.css                   # Tailwind layers, themes and content typography
├── tailwind.config.ts
├── postcss.config.js
├── tsconfig.json
├── tests/
│   ├── editor.spec.ts                   # Playwright smoke/e2e tests
│   └── fixtures/sample.png
├── playwright.config.ts
├── .env.example
├── README.md
└── LAUNCH-CHECKLIST.md
```

## Processing flow

1. The browser reads a local image file and checks its type, byte size and decoded pixel count.
2. Canvas downsamples the source to a reduced pixel grid.
3. PixelForge either builds a sampled median-cut palette or selects a preset palette, maps colors, and optionally applies Floyd–Steinberg error diffusion.
4. The reduced grid is enlarged with nearest-neighbour rendering for preview and PNG export.
5. Export actions create local download blobs; no upload API or cloud asset storage is used.

## Important scope notes

- Palette presets are color mappings, not generative styles or artist imitation.
- Transparent PNG preserves source alpha; no background-removal model is included.
- The palette sheet is a four-variant comparison image, not animated frames.
- Detailed SVG exports embed the raster preview after a 40,000-cell threshold.
- Generated code is a usable starting point, but the Python example may differ slightly from browser output because quantization libraries use different algorithms.
- Ad slots are off by default. Do not enable them before AdSense approval and the applicable consent setup.

## Later architecture options

If traffic or product needs justify it, add optional features behind clear privacy controls: an explicit crop tool, custom palette editor, batch mode, Web Worker processing for large images, and export-size presets. If an API is introduced, validate uploads, set strict byte/pixel limits, avoid permanent image storage by default, add rate limiting and document the data lifecycle before launch.
