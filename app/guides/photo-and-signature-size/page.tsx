import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardCheck, ImagePlus } from "lucide-react";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import BreadcrumbSchema from "@/components/shared/BreadcrumbSchema";
import AdSlot from "@/components/ads/AdSlot";
import RelatedGuides from "@/components/guides/RelatedGuides";

export const metadata: Metadata = {
  title: "Photo & Signature Size for Online Application Forms",
  description: "What photo and signature sizes online application forms typically ask for, how to hit a KB limit exactly, and a step-by-step workflow that avoids rejections.",
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/guides/photo-and-signature-size" } : undefined,
};

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "Photo and signature size for online application forms",
  description: "What photo and signature sizes online application forms typically ask for, how to hit a KB limit exactly, and a step-by-step workflow that avoids rejections.",
  author: { "@type": "Organization", name: "Pixel Art Maker" },
  publisher: { "@type": "Organization", name: "Pixel Art Maker" },
};

export default function PhotoSignatureSizeGuide() {
  return (
    <>
      <Navbar />
      <main className="px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        <article className="prose-pixel mx-auto max-w-3xl">
          <p className="eyebrow">Pixel Art Maker guide · 7 minute read</p>
          <h1>Photo and signature size for online application forms</h1>
          <p className="lead">Job portals, exam registrations and government services rarely accept a photo as-is: they want a JPG “between 20KB and 200KB”, a signature “10–100KB”, and sometimes exact pixel dimensions. This guide explains the common rules, and the three-step workflow that gets a file accepted the first time.</p>
          <p>The limits below come from real 2026 application instructions — but your form's own instructions always take priority. Rules vary between exams and portals, so open the official notice first, then follow the workflow.</p>

          <div className="my-8 rounded-2xl border border-accent-cyan/20 bg-charcoal-800 p-5 sm:p-6">
            <p className="!m-0 text-sm font-semibold text-accent-ivory">Quick start</p>
            <p className="!mb-4 !mt-2 text-sm leading-6 text-muted-foreground">Resize to the exact pixels with the Photo &amp; Signature Resizer first, then compress to a target inside the form&apos;s range — for example, 100KB for a 20–200KB limit. Never upload the camera original.</p>
            <Link href="/photo-signature-resizer" className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-semibold text-charcoal-900"><ImagePlus size={15} /> Resize photo &amp; signature</Link>
          </div>

          <h2>What application forms typically ask for</h2>
          <p>Across exam commissions, recruitment portals and admission forms, the same patterns repeat. The numbers below are representative — some forms are looser (up to 300KB), some stricter (50KB caps on older systems).</p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-muted-foreground">
                  <th className="py-2 pr-4 font-semibold text-accent-ivory">Upload</th>
                  <th className="py-2 pr-4 font-semibold">Typical size</th>
                  <th className="py-2 pr-4 font-semibold">Format</th>
                  <th className="py-2 font-semibold">Common extra rules</th>
                </tr>
              </thead>
              <tbody className="text-muted-foreground">
                <tr className="border-b border-white/5"><td className="py-2 pr-4 text-accent-ivory">Passport-style photo</td><td className="py-2 pr-4">20–200 KB</td><td className="py-2 pr-4">JPG / JPEG</td><td className="py-2">Plain white background, face covers most of the frame, recent photo</td></tr>
                <tr className="border-b border-white/5"><td className="py-2 pr-4 text-accent-ivory">Signature</td><td className="py-2 pr-4">10–100 KB</td><td className="py-2 pr-4">JPG / JPEG</td><td className="py-2">Black ink on plain white paper, signed exactly as on the ID</td></tr>
                <tr><td className="py-2 pr-4 text-accent-ivory">Documents / certificates</td><td className="py-2 pr-4">100–500 KB</td><td className="py-2 pr-4">PDF or JPG</td><td className="py-2">All pages legible, correct orientation</td></tr>
              </tbody>
            </table>
          </div>
          <p>A worked example: the UPSC Civil Services 2026 instructions ask for a colour JPG photo of 20–200KB named <em>photo</em> with your face covering at least three quarters of the frame on a plain white background, and a signature scanned as one JPG of 20–100KB at 350–500 pixels per side, written three times in black ink, one below the other. Other commissions publish different ranges — a different exam may allow 20–300KB or require 550×550 pixel minimums. Read yours.</p>

          <h2>1. Prepare the photo before touching file size</h2>
          <p>Start from the clearest original you have — not a copy that was already compressed, and not a photo of a photo. Crop first so the face fills the frame the form expects; many rejections happen because a normal passport crop has too much empty space above the head. The <Link href="/photo-signature-resizer">photo &amp; signature resizer</Link> handles the whole job for form uploads — exact presets, white padding and the file name the form expects. The <Link href="/image-cropper">image cropper</Link> sets free-form pixel bounds, and the <Link href="/image-resizer">image resizer</Link> lands on any custom dimensions.</p>
          <p>For signatures: sign three times on plain white paper with black ink (when the form asks for the triple-signature sheet), scan or photograph it in good light with no rotation, and crop it to a clean rectangle. Don't write your name and date on the photo — most instructions forbid it.</p>

          <h2>2. Compress to a target inside the range</h2>
          <p>Never aim at the exact ceiling. If the form says 20–200KB, target 100KB; if it says 20–100KB, target 50–70KB. The margin absorbs small differences between how the site measures a file and how your device does. Target-size compression does this in one step:</p>
          <p>Use the <Link href="/compress-image-to-100kb">compress image to 100KB</Link> preset for photo uploads, the <Link href="/compress-image-to-50kb">50KB preset</Link> for tight signature limits, or the <Link href="/image-compressor">image compressor</Link> for any custom target. The output shows the exact size next to every thumbnail, so you can verify before uploading.</p>
          <p>If the photo arrives from an iPhone as HEIC and the form refuses it, convert first with the <Link href="/heic-to-jpg">HEIC to JPG converter</Link> — then compress the JPG.</p>

          <AdSlot placement="guide.mid" />

          <h2>3. Verify before you submit</h2>
          <ul>
            <li><strong>Size</strong> — comfortably inside the stated range, not brushing the ceiling.</li>
            <li><strong>Format</strong> — JPG unless the form says otherwise. Screenshots saved as PNG are often rejected.</li>
            <li><strong>Dimensions</strong> — if pixel limits are given, the smallest and the largest accepted are both stated; land in between.</li>
            <li><strong>Clarity</strong> — face and signature sharp, correct orientation, no fingers or paper edges in frame.</li>
            <li><strong>Filename</strong> — some portals (notably UPSC) demand exact names like <em>photo</em> and <em>signature</em>.</li>
          </ul>

          <h2>When the upload is rejected anyway</h2>
          <p>First, read the error: “file size not within range” is a compression problem — lower the target slightly and retry. “Format not supported” is a conversion problem — save as JPG. “Dimensions invalid” is a resize problem. If the photo passes every rule and still fails, try a different browser or clear the upload field completely before re-adding the file; a stale cached file catches many applicants out.</p>

          <h2>Keep the original safe</h2>
          <p>Compressing creates a new file — your original photo stays untouched. Keep both: application portals often ask you to re-upload at later stages (interview letters, admit cards), and a fresh copy from the original always beats re-compressing an already-compressed file.</p>
          <p>Everything in this workflow runs in your browser. Your photos and signatures are never uploaded to our servers — which matters when the image is going onto an official application.</p>

          <p className="mt-10 inline-flex items-center gap-2 text-sm text-muted-foreground"><ClipboardCheck size={16} className="text-accent-emerald" aria-hidden="true" /> Print this page's checklist and tick it before every upload.</p>
        </article>
        <RelatedGuides current="photo-and-signature-size" />
      </main>
      <BreadcrumbSchema items={[{ name: "Home", url: "/" }, { name: "Guides", url: "/guides" }, { name: "Photo and signature size", url: "/guides/photo-and-signature-size" }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
      <Footer />
    </>
  );
}
