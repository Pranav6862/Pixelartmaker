"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles } from "lucide-react";

/** Navbar call-to-action. Hidden inside the editor — the tool is already open. */
export default function NavbarCta() {
  const pathname = usePathname();
  if (pathname?.startsWith("/dashboard")) return null;
  if (pathname?.startsWith("/pixel-art-editor")) {
    return (
      <Link
        href="/image-compressor"
        className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-charcoal-800 px-3.5 text-sm font-medium text-accent-ivory transition hover:bg-charcoal-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan"
      >
        Image tools
      </Link>
    );
  }
  return (
    <Link
      href="/pixel-art-editor"
      className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg bg-accent-cyan px-4 text-sm font-semibold text-charcoal-900 shadow-sm transition hover:brightness-110 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan"
    >
      <Sparkles size={15} aria-hidden="true" /> <span>Try pixel editor</span>
    </Link>
  );
}
