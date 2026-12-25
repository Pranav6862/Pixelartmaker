import type { Metadata } from "next";
import { asciiMeta } from "@/lib/seo";
import ToolSchema from "@/components/shared/ToolSchema";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ImageToolSwitcher from "@/components/tools/ImageToolSwitcher";

const description = "Compress MP4 and WebM videos to a target file size or quality, free in your browser. Set resolution, frame rate and audio — nothing is uploaded. Beta.";

export const metadata: Metadata = {
  title: "Video Compressor (Beta) - Shrink MP4 & WebM Files Online",
  description: asciiMeta(description),
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/video-compressor" } : undefined,
};

export default function VideoCompressorPage() {
  return <>
    <Navbar />
    <main className="pf-tool-page">
      <ImageToolSwitcher initialCategory="video" />
      <section className="border-t border-border bg-charcoal-900/40 px-4 py-12 sm:px-6">
        <article className="prose-pixel mx-auto max-w-3xl">
          <h2>Shrink a video to fit the limit</h2>
          <p>Upload forms, messaging apps and email all set file-size limits. Set a target — 16 MB for WhatsApp, 25 MB for email, or any custom value — and the compressor works out the video bitrate to fit, keeping the resolution and frame rate you choose. Prefer to trade quality yourself? Skip the target and use the quality slider instead.</p>
          <h2>What the settings mean</h2>
          <p>Resolution scales the picture down (50% of 1080p is 540p — often invisible on a phone, dramatically smaller on disk). Frame rate matters most for motion; keep the original for smooth footage, or drop to 24 or 15 for a person speaking to camera or a screen recording. Audio can be kept at 64–128 kbps or removed entirely, which is the single biggest saving for videos that do not need sound.</p>
          <h2>Beta — how the compressor works</h2>
          <p>Video compression runs at playback speed inside your browser using the built-in media recorder: a two-minute video takes about two minutes, and the page stays interactive throughout. Nothing is uploaded to a server. Output is MP4 (H.264) where your browser supports it and WebM elsewhere. iPhone .mov files use the HEVC codec, which Chrome and Firefox often cannot decode directly — but the tool's advanced compression mode processes any format (HEVC included) right in your browser using an in-device ffmpeg engine, so even those files compress without uploading. Because this tool is in beta, always check the result before replacing your original — and keep the source file. For images, the <Link href="/image-compressor">image compressor</Link> and <Link href="/photo-signature-resizer">photo &amp; signature resizer</Link> are fully polished tools with exact-target compression.</p>
        </article>
      </section>
    </main>
    <Footer />
      <ToolSchema name="Video Compressor" path="/video-compressor" description={asciiMeta(description)} />
  </>;
}
