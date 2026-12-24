# Design Version 2 — the saved "beautiful" snapshot

**Saved on user request (2026-12-25): the user loves this design — "it looks beautiful".**

The exact code state is permanently preserved as the git tag **`design-v2`**
(commit `f4daafc`). To view or restore any detail of it:

```bash
git checkout design-v2            # browse the exact v2 state
git diff design-v2 -- <file>      # compare any file against v2
```

## What defines the v2 look

### Category toggle (Images / PDF / QR code / Video) — `components/tools/ImageToolSwitcher.tsx`
- Container: `glass-surface glass-deck` — frosted glass, `rounded-2xl`, `p-2`, max-w-xl, 4-column grid.
- Tabs: `glass-seg` — `rounded-xl`, min-h-12, 15px medium; active tab = ivory text,
  inactive = muted with brightening hover; Video keeps the small orange BETA pill.
- Active tab glass pill (`.glass-seg[aria-selected="true"]` in `styles/globals.css`):
  gradient `rgba(255,255,255,.14) → .07`, 1px white/.16 border, layered shadow
  `0 4px 16px rgba(0,0,0,.26)` + inset top highlight `.22` + inset bottom shade `.1`.
  Light theme: white `.95 → .82` gradient with dark/.16 border.

### Brand colors
`accent-cyan #38c7d5` · `accent-emerald #126a5b` · `accent-orange` (BETA pill) ·
`accent-ivory #fff1c1` · charcoal-900/800/700 backgrounds · muted-foreground text.

### Buttons (v2 recipes)
- Primary CTA: `min-h-12 w-full rounded-xl bg-accent-cyan px-4 text-sm font-bold text-charcoal-900 hover:brightness-110 active:scale-[0.99]`.
- Toggle option: `min-h-10 rounded-lg border px-3 text-xs font-medium` — active:
  `border-accent-cyan/70 bg-accent-cyan/10 text-accent-ivory`; inactive: `border-white/10 bg-charcoal-900 text-muted-foreground`.
- Pill preset: `min-h-9 rounded-full border px-3 text-[11px]` — active cyan/10 fill.

### Logo (v2 mark)
Crisp 2×2 pixel grid on a teal (`#38c7d5`) rounded square — three dark pixels
(`#0b0f0e`), one cream pixel (`#fff1c1`). Source: `app/icon.svg`.

## Guarantee
Future visual work must keep the v2 identity: same shapes, radii, colors and
glass treatment. Motion/animation may be ADDED; the design itself is not
changed without the user asking.
