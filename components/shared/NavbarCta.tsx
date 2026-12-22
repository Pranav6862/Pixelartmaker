"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles } from "lucide-react";

/** Navbar call-to-action. Hidden inside the editor — the tool is already open. */
export default function NavbarCta() {
  const pathname = usePathname();
  if (pathname?.startsWith("/pixel-art-editor") || pathname?.startsWith("/dashboard") || pathname === "/image-compressor") return null;
  return (
    <Link
      href="/pixel-art-editor"
      className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-b from-accent-cyan to-accent-cyan/85 px-4 text-sm font-semibold text-charcoal-900 shadow-[0_6px_22px_rgba(88,230,224,0.28),inset_0_1px_0_rgba(255,255,255,0.35)] transition hover:brightness-110 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-cyan"
    >
      <Sparkles size={15} aria-hidden="true" /> <span>Try pixel editor</span>
    </Link>
  );
}
