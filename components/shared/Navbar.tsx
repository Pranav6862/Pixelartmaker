"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { ChevronDown, LayoutGrid } from "lucide-react";
import NavbarCta from "@/components/shared/NavbarCta";
import ThemeToggle from "@/components/shared/ThemeToggle";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

export default function Navbar() {
  const pathname = usePathname() ?? "/";
  const toolsMenuRef = useRef<HTMLDetailsElement>(null);
  const closeToolsMenu = () => {
    if (toolsMenuRef.current) toolsMenuRef.current.open = false;
  };
  const routePath = basePath && pathname.startsWith(basePath) ? pathname.slice(basePath.length) : pathname;
  const isHome = routePath === "/" || routePath === "";
  const isEditor = routePath.startsWith("/pixel-art-editor") || routePath.startsWith("/dashboard");
  const isToolsRoute = routePath.startsWith("/image-") || routePath.startsWith("/pdf-");
  // In-page section links must skip the router: a soft navigation to the same
  // route re-renders the home tree and blanks every reveal element, which reads
  // as a freeze. A plain anchor is a same-document scroll on the home page and
  // a normal, correct load from any other page.
  const sectionTarget = (hash: string) => (isHome ? hash : `${basePath}/${hash}`);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/5 bg-charcoal-900/90 px-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl sm:px-6">
      <nav aria-label="Main navigation" className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4">
        <a href={isHome ? "#top" : `${basePath}/`} className="flex shrink-0 items-center gap-2.5" aria-label="Pixel Art Maker home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-cyan text-charcoal-900 shadow-xs">
            <LayoutGrid size={19} strokeWidth={2.4} />
          </span>
          <span className="text-lg font-bold tracking-tight text-accent-ivory">Pixel Art Maker</span>
        </a>

        {!isEditor && (
          <div className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            <a href={sectionTarget("#features")} className="transition hover:text-accent-ivory">Features</a>
            <a href={sectionTarget("#how-it-works")} className="transition hover:text-accent-ivory">How it works</a>
            <Link href="/guides" className="transition hover:text-accent-ivory">Guides</Link>
            <details ref={toolsMenuRef} className="group relative">
              <summary className={`inline-flex cursor-pointer list-none items-center gap-1.5 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-cyan ${isToolsRoute ? "text-accent-cyan" : "hover:text-accent-ivory"}`}>Image tools <ChevronDown size={14} aria-hidden="true" /></summary>
              <div onClick={closeToolsMenu} className="absolute left-0 top-full mt-3 w-52 rounded-xl border border-white/10 bg-charcoal-800 p-1.5 shadow-soft">
                <Link href="/image-compressor" className="block rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition hover:bg-charcoal-900 hover:text-accent-ivory">Image Compressor</Link>
                <Link href="/image-resizer" className="block rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition hover:bg-charcoal-900 hover:text-accent-ivory">Image Resizer</Link>
                <Link href="/image-converter" className="block rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition hover:bg-charcoal-900 hover:text-accent-ivory">Image Converter</Link>
                <Link href="/image-cropper" className="block rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition hover:bg-charcoal-900 hover:text-accent-ivory">Image Cropper</Link>
                <Link href="/favicon-maker" className="block rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition hover:bg-charcoal-900 hover:text-accent-ivory">Favicon Maker</Link>
                <Link href="/background-remover" className="block rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition hover:bg-charcoal-900 hover:text-accent-ivory">Background Remover</Link>
                <Link href="/pdf-compressor" className="block rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition hover:bg-charcoal-900 hover:text-accent-ivory">PDF tools</Link>
              </div>
            </details>
            <Link href="/about" className="transition hover:text-accent-ivory">About</Link>
          </div>
        )}

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <NavbarCta />
        </div>
      </nav>
    </header>
  );
}
