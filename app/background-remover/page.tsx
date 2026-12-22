import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ImageToolSwitcher from "@/components/tools/ImageToolSwitcher";

const description = "Remove an image background and download a transparent PNG using the browser-side cutout tool also available in Pixel Art Maker's editor.";

export const metadata: Metadata = {
  title: "Background Remover – Make a Transparent PNG",
  description,
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/background-remover" } : undefined,
};

export default function BackgroundRemoverPage() {
  return <>
    <Navbar />
    <main className="pf-tool-page">
      <ImageToolSwitcher initialMode="background" />
      <section className="border-t border-border bg-charcoal-900/40 px-4 py-12 sm:px-6">
        <article className="prose-pixel mx-auto max-w-3xl">
          <h2>Remove an image background in your browser</h2>
          <p>Choose an image and run the local cutout tool to create a transparent PNG. It uses the same classical color-and-edge estimation method as the background-removal beta in the pixel editor. Your source file is processed in your browser and is not sent to our server.</p>
          <h2>What to expect from the cutout</h2>
          <p>This is not an AI cloud service or a manual masking editor. The tool estimates a foreground subject from the image colors, border and neighboring edges. Clear subjects against a relatively simple, contrasting background usually produce more useful results. Busy scenes, similar foreground and background colors, shadows, hair and fine details can lead to imperfect edges; inspect the transparent preview before using it.</p>
          <p>The tool exports a PNG with transparency and does not overwrite your source. For additional edits, try the <Link href="/image-cropper">image cropper</Link>, <Link href="/image-resizer">image resizer</Link>, or <Link href="/image-converter">image converter</Link>. You can also use background removal from the <Link href="/pixel-art-editor">pixel editor</Link>.</p>
        </article>
      </section>
    </main>
    <Footer />
  </>;
}
