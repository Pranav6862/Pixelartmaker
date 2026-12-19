import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ImagePlus } from "lucide-react";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";

export const metadata: Metadata = {
  title: "Page not found",
  description: "That page does not exist. The converter and the pixel art guides are still here.",
};

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main className="px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        <div className="mx-auto flex min-h-[55vh] max-w-2xl flex-col items-center justify-center text-center">
          <p className="font-pixel text-5xl text-accent-emerald sm:text-6xl">404</p>
          <h1 className="mt-5 text-3xl font-semibold tracking-tight text-accent-ivory sm:text-4xl">Page not found</h1>
          <p className="mt-4 max-w-md leading-7 text-muted-foreground">
            That page does not exist. It may have moved, or the link may be wrong. The converter and the guides are still here.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/" className="glass-btn inline-flex min-h-11 items-center gap-2 rounded-lg px-5 text-sm font-medium text-accent-ivory">
              <ArrowLeft size={16} /> Back to home
            </Link>
            <Link href="/pixel-art-editor" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent-cyan px-5 text-sm font-semibold text-charcoal-900 transition hover:brightness-110">
              <ImagePlus size={16} /> Open the editor
            </Link>
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            Looking for help? Browse the <Link href="/guides" className="text-accent-cyan hover:underline">pixel art guides</Link>.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
