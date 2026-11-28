import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-white/5 px-4 py-10 sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link href="/" className="text-sm font-semibold tracking-tight text-accent-ivory">PixelForge</Link>
          <p className="mt-1 text-xs text-muted-foreground">A small, browser-based tool for making pixel art.</p>
        </div>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
          <Link href="/dashboard" className="hover:text-accent-cyan">Editor</Link>
          <Link href="/guides" className="hover:text-accent-cyan">Guides</Link>
          <Link href="/about" className="hover:text-accent-cyan">About</Link>
          <Link href="/contact" className="hover:text-accent-cyan">Contact</Link>
          <Link href="/privacy" className="hover:text-accent-cyan">Privacy</Link>
          <Link href="/terms" className="hover:text-accent-cyan">Terms</Link>
        </nav>
      </div>
      <div className="mx-auto mt-7 max-w-7xl border-t border-white/5 pt-4 text-[11px] text-muted-foreground">© {new Date().getFullYear()} PixelForge. Built for playful pixels.</div>
    </footer>
  );
}
