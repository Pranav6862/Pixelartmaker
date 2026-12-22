/**
 * Sanitize strings that end up in <title>, meta description, OpenGraph and
 * Twitter tags. Some share/OG crawlers decode content attributes as
 * Windows-1252, which turns "–" into "â". Metadata therefore sticks to ASCII;
 * visible on-page copy keeps its proper typography.
 */
const ASCII_MAP: Record<string, string> = {
  "\u2013": "-", // –
  "\u2014": "-", // —
  "\u2012": "-",
  "\u2015": "-",
  "\u2018": "'", // ‘
  "\u2019": "'", // ’
  "\u201A": "'",
  "\u2032": "'",
  "\u201C": "'", // “ (avoid breaking double-quoted TS strings)
  "\u201D": "'", // ”
  "\u201E": "'",
  "\u2033": "'",
  "\u00D7": "x", // ×
  "\u00B7": "-", // ·
  "\u2192": "->", // →
  "\u00A0": " ",
  "\u2026": "...", // …
  "\u2264": "<=",
  "\u2265": ">=",
  "\u2122": "(TM)",
  "\u00AE": "(R)",
  "\u00A9": "(C)",
};

export function asciiMeta(value: string): string {
  return value.replace(/[\u2013\u2014\u2012\u2015\u2018\u2019\u201A\u2032\u201C\u201D\u201E\u2033\u00D7\u00B7\u2192\u00A0\u2026\u2264\u2265\u2122\u00AE\u00A9]/g, (char) => ASCII_MAP[char] ?? char).replace(/[^\x20-\x7E]/g, "");
}
