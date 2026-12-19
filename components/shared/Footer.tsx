import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-white/5 px-4 py-8 sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Link href="/" className="text-sm font-semibold tracking-tight text-accent-ivory">Pixel Art Maker</Link>
          <span className="text-xs text-muted-foreground">A small, browser-based tool for making pixel art.</span>
        </div>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
          <Link href="/pixel-art-editor" className="transition hover:text-accent-cyan">Editor</Link>
          <Link href="/image-compressor" className="transition hover:text-accent-cyan">Image Compressor</Link>
          <Link href="/pdf-compressor" className="transition hover:text-accent-cyan">PDF Compressor</Link>
          <Link href="/image-resizer" className="transition hover:text-accent-cyan">Image Resizer</Link>
          <Link href="/image-converter" className="transition hover:text-accent-cyan">Image Converter</Link>
          <Link href="/image-cropper" className="transition hover:text-accent-cyan">Image Cropper</Link>
          <Link href="/favicon-maker" className="transition hover:text-accent-cyan">Favicon Maker</Link>
          <Link href="/background-remover" className="transition hover:text-accent-cyan">Background Remover</Link>
          <Link href="/guides" className="transition hover:text-accent-cyan">Guides</Link>
          <Link href="/about" className="transition hover:text-accent-cyan">About</Link>
          <Link href="/contact" className="transition hover:text-accent-cyan">Contact</Link>
          <Link href="/privacy" className="transition hover:text-accent-cyan">Privacy</Link>
          <Link href="/terms" className="transition hover:text-accent-cyan">Terms</Link>
        </nav>
      </div>
      <p className="mx-auto mt-6 max-w-7xl text-[11px] text-muted-foreground">© {new Date().getFullYear()} Pixel Art Maker. Built for playful pixels.</p>
    </footer>
  );
}
