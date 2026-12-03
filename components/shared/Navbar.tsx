import Link from "next/link";
import { LayoutGrid } from "lucide-react";
import NavbarCta from "@/components/shared/NavbarCta";
import ThemeToggle from "@/components/shared/ThemeToggle";

export default function Navbar() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/5 bg-charcoal-900/90 px-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl sm:px-6">
      <nav aria-label="Main navigation" className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Pixel Art Garden home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-cyan text-charcoal-900 shadow-xs">
            <LayoutGrid size={19} strokeWidth={2.4} />
          </span>
          <span className="text-lg font-bold tracking-tight text-accent-ivory">Pixel Art Garden</span>
        </Link>

        <div className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
          <Link href="/#features" className="transition hover:text-accent-ivory">Features</Link>
          <Link href="/#how-it-works" className="transition hover:text-accent-ivory">How it works</Link>
          <Link href="/guides" className="transition hover:text-accent-ivory">Guides</Link>
          <Link href="/about" className="transition hover:text-accent-ivory">About</Link>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <NavbarCta />
        </div>
      </nav>
    </header>
  );
}
