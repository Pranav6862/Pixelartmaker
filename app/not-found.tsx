import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ImagePlus } from "lucide-react";

export const metadata: Metadata = {
  title: "Page not found",
  description: "That page does not exist. The converter and the pixel art guides are still here.",
};

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-charcoal-900 px-4 text-center text-accent-ivory">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-emerald">404</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Page not found</h1>
      <p className="mt-4 max-w-md leading-7 text-muted-foreground">
        That page does not exist. It may have moved, or the link may be wrong. The converter and the guides are still here.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/" className="glass-btn inline-flex min-h-11 items-center gap-2 rounded-lg px-5 text-sm font-medium text-accent-ivory">
          <ArrowLeft size={16} /> Back to home
        </Link>
        <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent-cyan px-5 text-sm font-semibold text-charcoal-900 transition hover:brightness-110">
          <ImagePlus size={16} /> Open the editor
        </Link>
      </div>
      <p className="mt-6 text-sm text-muted-foreground">
        Looking for help? Browse the <Link href="/guides" className="text-accent-cyan hover:underline">pixel art guides</Link>.
      </p>
    </main>
  );
}
