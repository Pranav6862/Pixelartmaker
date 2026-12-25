import type { Metadata } from "next";
import { asciiMeta } from "@/lib/seo";
import ToolSchema from "@/components/shared/ToolSchema";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ImageToolSwitcher from "@/components/tools/ImageToolSwitcher";

const description = "Remove an image background and download a transparent PNG. Choose a fast local cutout or a higher-quality AI model that runs in your browser — your images stay on your device.";

export const metadata: Metadata = {
  title: "Background Remover - Make a Transparent PNG",
  description: asciiMeta(description),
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
          <p>Choose an image, pick a removal method, and download a transparent PNG. <strong>Fast</strong> uses the local color-and-edge cutout and runs in seconds; it works well on simple, contrasting backgrounds. <strong>High quality</strong> runs a neural subject-segmentation model inside your browser for cleaner edges around hair, fine details, and busy scenes. Your source file is processed on your device and is not sent to a server.</p>
          <h2>What to expect from the cutout</h2>
          <p>Fast estimates the subject from image colors and borders, so similar foreground and background colors, shadows and fine details can leave imperfect edges. High quality handles complex scenes much better; its first run downloads the AI model files (about 80 MB) from the model host, and your browser caches them afterwards. In both modes the image itself never leaves your device.</p>
          <p>The tool exports a PNG with transparency and does not overwrite your source. Inspect the transparent preview before using the result. For additional edits, try the <Link href="/image-cropper">image cropper</Link>, <Link href="/image-resizer">image resizer</Link>, or <Link href="/image-converter">image converter</Link>. You can also use the fast cutout from the <Link href="/pixel-art-editor">pixel editor</Link>.</p>
        </article>
      </section>
    </main>
    <Footer />
      <ToolSchema name="Background Remover" path="/background-remover" description={asciiMeta(description)} />
  </>;
}
