import type { Metadata } from "next";
import Link from "next/link";
import { ImagePlus } from "lucide-react";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import BreadcrumbSchema from "@/components/shared/BreadcrumbSchema";
import AdSlot from "@/components/ads/AdSlot";
import RelatedGuides from "@/components/guides/RelatedGuides";

export const metadata: Metadata = {
  title: "How to Compress an Image for an Online Form",
  description: "A step-by-step workflow for fitting a photo into an online form's file-size limit - target-size compression, format choices, and how to avoid the rejection loop.",
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/guides/compress-image-for-forms" } : undefined,
};

const articleSchema = {
  "@context": "https://schema.org",
  "@type": "Article",
  headline: "How to compress an image for an online form",
  description: "A step-by-step workflow for fitting a photo into an online form's file-size limit — target-size compression, format choices, and how to avoid the rejection loop.",
  author: { "@type": "Organization", name: "Pixel Art Maker" },
  publisher: { "@type": "Organization", name: "Pixel Art Maker" },
};

export default function CompressForFormsGuide() {
  return (
    <>
      <Navbar />
      <main className="px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        <article className="prose-pixel mx-auto max-w-3xl">
          <p className="eyebrow">Pixel Art Maker guide · 5 minute read</p>
          <h1>How to compress an image for an online form</h1>
          <p className="lead">The form says “JPG under 200KB” and your phone photo is 4MB. Re-saving it a few times is a guessing game — target-size compression ends it: set the limit once and download a file that fits.</p>
          <p>This guide is the practical companion to our <Link href="/guides/photo-and-signature-size">photo and signature size guide</Link>: it covers the compression step in detail — which mode to use, what quality actually means, and what to do when a form keeps rejecting the upload. If the form also demands exact pixels and specific file names, the <Link href="/photo-signature-resizer">photo &amp; signature resizer</Link> handles the whole job in one pass.</p>

          <div className="my-8 rounded-2xl border border-accent-cyan/20 bg-charcoal-800 p-5 sm:p-6">
            <p className="!m-0 text-sm font-semibold text-accent-ivory">Quick start</p>
            <p className="!mb-4 !mt-2 text-sm leading-6 text-muted-foreground">Open the target-size preset that matches your form (or type any value), drop the photo, and download. One setting, no guessing.</p>
            <Link href="/compress-image-to-100kb" className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent-cyan px-4 text-sm font-semibold text-charcoal-900"><ImagePlus size={15} /> Compress a photo to 100KB</Link>
          </div>

          <h2>1. Read the limit properly</h2>
          <p>Forms state a range — “between 20KB and 200KB”, “10–100KB” — or a single ceiling. Note three things: the size range, the accepted format (usually JPG), and any pixel dimensions. A file inside the size range but in the wrong format is still rejected.</p>
          <p>Target the middle of the range, not the top. The margin protects you from small measurement differences and keeps some headroom if the form also re-checks the file after cropping it.</p>

          <h2>2. Compress with a target size, not a quality guess</h2>
          <p>Quality sliders (“60% quality”) don't tell you the resulting size — the same setting produces a 90KB file for one photo and a 400KB file for another. Target-size mode asks the opposite question: given a fixed size budget, produce the best-looking file that fits.</p>
          <p>The presets make it one click: <Link href="/compress-image-to-50kb">50KB</Link> for the strictest caps, <Link href="/compress-image-to-100kb">100KB</Link> for the classic application limit, <Link href="/compress-image-to-200kb">200KB</Link> for admission and listing forms, <Link href="/compress-image-to-500kb">500KB</Link> for generous uploads. Anything unusual — a 30KB signature, a 350KB certificate — works in the <Link href="/image-compressor">image compressor</Link> with any number you type.</p>

          <h2>3. Choose the right output format</h2>
          <p>JPG for photographs — it reaches small sizes with the least visible damage, and it is what forms expect. PNG for signature scans and text-heavy documents where crisp black-on-white edges matter; PNG files are larger, so let the target size guide the trade-off. If your photo is an iPhone HEIC, the compressor handles it directly, or convert with <Link href="/heic-to-jpg">HEIC to JPG</Link> first if the form itself insists on receiving a JPG.</p>

          <AdSlot placement="guide.mid" />

          <h2>4. When the form still rejects the file</h2>
          <ul>
            <li><strong>“Size not within range”</strong> — check the exact number the form reports. If it wants larger, raise the target; if smaller, lower it. The readout next to each thumbnail shows the true size.</li>
            <li><strong>“Invalid format”</strong> — the file is probably a PNG or WebP named .jpg. Convert it properly with the <Link href="/image-converter">image converter</Link>.</li>
            <li><strong>“Dimensions invalid”</strong> — resize first with the <Link href="/image-resizer">image resizer</Link>, then compress. Doing it in the other order can push the file back over the limit.</li>
            <li><strong>Upload stalls or fails silently</strong> — try another browser, clear the upload field completely, and re-add the file. The photo itself may already be fine.</li>
          </ul>

          <h2>5. Keep the original</h2>
          <p>Compression writes a new file and leaves the source untouched. Keep both — a second form, a correction window or a later interview stage will ask again, and a fresh compression from the original always looks better than compressing an already-compressed copy twice.</p>
          <p>Every tool in this workflow runs in your browser: nothing is uploaded, stored or shared, so your application photos stay yours.</p>
        </article>
        <RelatedGuides current="compress-image-for-forms" />
      </main>
      <BreadcrumbSchema items={[{ name: "Home", url: "/" }, { name: "Guides", url: "/guides" }, { name: "Compress an image for an online form", url: "/guides/compress-image-for-forms" }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
      <Footer />
    </>
  );
}
