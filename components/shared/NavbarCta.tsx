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
      className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-semibold text-charcoal-900 transition hover:brightness-110"
    >
      <Sparkles size={15} /> Try free
    </Link>
  );
}
