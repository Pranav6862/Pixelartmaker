"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LayoutGrid, Menu, X } from "lucide-react";
import NavbarCta from "@/components/shared/NavbarCta";
import ThemeToggle from "@/components/shared/ThemeToggle";
import TrayButton from "@/components/shared/TrayButton";
import { useTray } from "@/lib/tray-context";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const toolColumns: { heading: string; links: { href: string; label: string }[] }[][] = [
  [
    {
      heading: "Compress & convert",
      links: [
        { href: "/image-compressor", label: "Image Compressor" },
        { href: "/image-resizer", label: "Image Resizer" },
        { href: "/photo-signature-resizer", label: "Photo & Signature Resizer" },
        { href: "/image-converter", label: "Image Converter" },
      ],
    },
    {
      heading: "Generate & 3D",
      links: [
        { href: "/3d-pixel-art", label: "3D Pixel Art" },
        { href: "/qr-code-generator", label: "QR Code Generator" },
      ],
    },
  ],
  [
    {
      heading: "Edit & create",
      links: [
        { href: "/image-cropper", label: "Image Cropper" },
        { href: "/image-watermark", label: "Watermark Image" },
        { href: "/watermark-remover", label: "Watermark Remover" },
        { href: "/background-remover", label: "Background Remover" },
        { href: "/favicon-maker", label: "Favicon Maker" },
      ],
    },
    {
      heading: "Video & documents",
      links: [
        { href: "/video-compressor", label: "Video Compressor" },
        { href: "/pdf-compressor", label: "PDF tools" },
      ],
    },
  ],
];

// Flattened for the mobile menu, which lists every tool in one column.
const toolGroups = toolColumns.flat();

export default function Navbar() {
  const pathname = usePathname() ?? "/";
  const tray = useTray();
  const toolsMenuRef = useRef<HTMLDetailsElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeToolsMenu = () => {
    if (toolsMenuRef.current) toolsMenuRef.current.open = false;
  };

  const routePath = basePath && pathname.startsWith(basePath) ? pathname.slice(basePath.length) : pathname;
  const isHome = routePath === "/" || routePath === "";
  const isEditor = routePath.startsWith("/pixel-art-editor") || routePath.startsWith("/dashboard");
  const isToolsRoute =
    routePath.startsWith("/image-") ||
    routePath.startsWith("/pdf-") ||
    routePath.startsWith("/favicon-") ||
    routePath.startsWith("/background-") ||
    routePath.startsWith("/qr-") ||
    routePath.startsWith("/watermark-") ||
    routePath.startsWith("/compress-image-") ||
    routePath.startsWith("/heic-to-") ||
    routePath.startsWith("/webp-to-") ||
    routePath.startsWith("/jpg-to-") ||
    routePath.startsWith("/png-to-") ||
    routePath.startsWith("/video-") ||
    routePath.startsWith("/3d-pixel-art");
  // In-page section links must skip the router: a soft navigation to the same
  // route re-renders the home tree and blanks every reveal element, which reads
  // as a freeze. A plain anchor is a same-document scroll on the home page and
  // a normal, correct load from any other page.
  const sectionTarget = (hash: string) => (isHome ? hash : `${basePath}/${hash}`);

  // Close menus when navigating to another route.
  useEffect(() => {
    setMobileOpen(false);
    closeToolsMenu();
  }, [pathname]);

  // Close desktop dropdown on outside click and close both menus on Escape.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeToolsMenu();
        setMobileOpen(false);
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      const details = toolsMenuRef.current;
      if (details?.open && !details.contains(event.target as Node)) {
        details.open = false;
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-charcoal-900/85 px-4 shadow-[0_8px_32px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl sm:px-6">
      <nav aria-label="Main navigation" className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4">
        <a href={isHome ? "#top" : `${basePath}/`} className="flex shrink-0 items-center gap-2.5" aria-label="Pixel Art Maker home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-accent-cyan to-accent-emerald text-charcoal-900 shadow-[0_4px_16px_rgba(56,199,213,0.28)]">
            <LayoutGrid size={19} strokeWidth={2.4} />
          </span>
          <span className="text-lg font-bold tracking-tight text-accent-ivory">Pixel Art Maker</span>
        </a>

        {!isEditor && (
          <div className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
            <a href={sectionTarget("#features")} className="transition hover:text-accent-ivory">Features</a>
            <a href={sectionTarget("#how-it-works")} className="transition hover:text-accent-ivory">How it works</a>
            <Link href="/guides" className={`transition ${routePath.startsWith("/guides") ? "text-accent-cyan" : "hover:text-accent-ivory"}`}>Guides</Link>
            <details ref={toolsMenuRef} className="group relative">
              <summary className={`inline-flex cursor-pointer list-none items-center gap-1.5 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-cyan ${isToolsRoute ? "text-accent-cyan" : "hover:text-accent-ivory"}`}>
                Tools <ChevronDown size={14} className="transition group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div onClick={closeToolsMenu} className="absolute left-1/2 top-full mt-3 w-[min(92vw,30rem)] -translate-x-1/2 rounded-2xl border border-white/10 bg-charcoal-800 p-1.5 shadow-[0_16px_48px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
                <div className="flex gap-1">
                  {toolColumns.map((column, columnIndex) => (
                    <div key={columnIndex} className="min-w-0 flex-1">
                      {column.map((group) => (
                        <div key={group.heading} className="border-b border-white/5 px-1.5 py-1.5 last:border-b-0">
                          <p className="px-2.5 pb-1 pt-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{group.heading}</p>
                          {group.links.map((tool) => {
                            const active = routePath === tool.href;
                            return (
                              <Link
                                key={tool.href}
                                href={tool.href}
                                aria-current={active ? "page" : undefined}
                                className={`block rounded-xl px-3 py-2 text-sm transition ${active ? "bg-accent-cyan/12 font-medium text-accent-cyan" : "text-muted-foreground hover:bg-charcoal-900/80 hover:text-accent-ivory"}`}
                              >
                                {tool.label}
                              </Link>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </details>
            <Link href="/about" className={`transition ${routePath === "/about" ? "text-accent-cyan" : "hover:text-accent-ivory"}`}>About</Link>
          </div>
        )}

        <div className="flex items-center gap-2">
          <TrayButton />
          <ThemeToggle />
          <NavbarCta />
          {!isEditor && (
            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-menu"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-charcoal-800 text-muted-foreground transition hover:text-accent-ivory md:hidden"
            >
              {mobileOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
            </button>
          )}
        </div>
      </nav>

      {!isEditor && mobileOpen && (
        <div
          id="mobile-nav-menu"
          className="border-t border-white/10 bg-charcoal-900/95 pb-5 pt-3 shadow-[0_24px_48px_rgba(0,0,0,0.45)] backdrop-blur-xl md:hidden"
        >
          <div className="mx-auto max-w-7xl space-y-4">
            <div className="grid grid-cols-2 gap-1.5">
              <a href={sectionTarget("#features")} onClick={() => setMobileOpen(false)} className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-accent-ivory transition hover:bg-charcoal-800">Features</a>
              <a href={sectionTarget("#how-it-works")} onClick={() => setMobileOpen(false)} className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-accent-ivory transition hover:bg-charcoal-800">How it works</a>
              <Link href="/guides" onClick={() => setMobileOpen(false)} className={`flex min-h-11 items-center rounded-xl px-3 text-sm font-medium transition hover:bg-charcoal-800 ${routePath.startsWith("/guides") ? "bg-accent-cyan/10 text-accent-cyan" : "text-accent-ivory"}`}>Guides</Link>
              <Link href="/about" onClick={() => setMobileOpen(false)} className={`flex min-h-11 items-center rounded-xl px-3 text-sm font-medium transition hover:bg-charcoal-800 ${routePath === "/about" ? "bg-accent-cyan/10 text-accent-cyan" : "text-accent-ivory"}`}>About</Link>
            </div>
            {tray?.available ? (
              <button
                type="button"
                onClick={() => { setMobileOpen(false); tray.setOpen(true); }}
                className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-white/10 bg-charcoal-800 px-3 text-sm font-medium text-accent-ivory transition hover:border-accent-cyan/60"
              >
                Tray
                {tray.items.length > 0 ? (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-cyan px-1.5 text-[11px] font-bold tabular-nums text-charcoal-900">{tray.items.length}</span>
                ) : null}
                <span className="ml-auto text-[11px] font-normal text-muted-foreground">Reuse an image in another tool</span>
              </button>
            ) : null}
            <div className="border-t border-white/10 pt-3">
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">All tools</p>
              <div className="space-y-3">
                {toolGroups.map((group) => (
                  <div key={group.heading}>
                    <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/70">{group.heading}</p>
                    <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                      {group.links.map((tool) => {
                        const active = routePath === tool.href;
                        return (
                          <Link
                            key={tool.href}
                            href={tool.href}
                            onClick={() => setMobileOpen(false)}
                            aria-current={active ? "page" : undefined}
                            className={`flex min-h-11 items-center rounded-xl px-3 text-sm transition ${active ? "bg-accent-cyan/12 font-semibold text-accent-cyan" : "text-muted-foreground hover:bg-charcoal-800 hover:text-accent-ivory"}`}
                          >
                            {tool.label}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
