import type { Metadata } from "next";
import { asciiMeta } from "@/lib/seo";
import ToolSchema from "@/components/shared/ToolSchema";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ImageToolSwitcher from "@/components/tools/ImageToolSwitcher";

const description = "Crop an image online, adjust the crop bounds, rotate or flip it, and download a PNG copy. Preview changes locally in your browser.";

export const metadata: Metadata = {
  title: "Image Cropper - Crop, Rotate & Flip Images Online",
  description: asciiMeta(description),
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/image-cropper" } : undefined,
};

export default function ImageCropperPage() {
  return <>
    <Navbar />
    <main className="pf-tool-page">
      <ImageToolSwitcher initialMode="crop" />
      <section className="border-t border-border bg-charcoal-900/40 px-4 py-12 sm:px-6">
        <article className="prose-pixel mx-auto max-w-3xl">
          <h2>Crop an image and preview the result</h2>
          <p>Select an image, set the crop rectangle using its pixel coordinates, then rotate or flip the preview if needed. Apply the crop to create a PNG copy. The original file remains unchanged, and image processing runs in your browser.</p>
          <h2>Set a crop area or aspect ratio</h2>
          <p>The crop controls specify the left and top offset, width, and height in pixels. Use those values to choose a framing or approximate an aspect ratio; this tool does not provide a fixed-ratio preset. Check the preview before downloading, especially after rotating or flipping.</p>
          <h2>Continue editing</h2>
          <p>For exact output dimensions, open the <Link href="/image-resizer">image resizer</Link>. To convert the cropped image to another format, use the <Link href="/image-converter">image converter</Link>; to fit a file-size ceiling, use the <Link href="/image-compressor">image compressor</Link>.</p>
        </article>
      </section>
    </main>
    <Footer />
      <ToolSchema name="Image Cropper" path="/image-cropper" description={asciiMeta(description)} />
  </>;
}
