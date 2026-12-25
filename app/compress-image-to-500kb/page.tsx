import type { Metadata } from "next";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ToolLanding from "@/components/marketing/ToolLanding";
import ImageWorkflows from "@/components/tools/ImageWorkflows";

export const metadata: Metadata = {
  title: "Compress Image to 500KB Online - Free, Private & Fast",
  description: "Reduce a photo to 500KB for listings, uploads and attachments while keeping it sharp. Target-size compression runs in your browser - no uploads, no watermarks.",
  alternates: { canonical: "/compress-image-to-500kb" },
  openGraph: {
    title: "Compress Image to 500KB Online - Free, Private & Fast",
    description: "Reduce a photo to 500KB for listings and uploads while keeping it sharp. Runs in your browser - no uploads.",
    url: "/compress-image-to-500kb",
    type: "website",
  },
};

export default function CompressTo500KbPage() {
  return (
    <>
      <Navbar />
      <main>
        <ToolLanding
          breadcrumb={[{ name: "Home", url: "/" }, { name: "Image compressor", url: "/image-compressor" }, { name: "Compress image to 500KB", url: "/compress-image-to-500kb" }]}
          eyebrow="Image compressor preset"
          title="Compress image to 500KB"
          lead="The friendly limit: 500KB is enough for a sharp photo and small enough for marketplaces, real-estate listings and upload forms that cap files at half a megabyte. The compressor below starts at a 500KB target."
          trust={["Runs in your browser — images never upload", "No watermark added", "Near-original quality at 500KB"]}
          steps={[
            { title: "Drop the original photo", text: "Full-size phone photos work great here — 500KB keeps most of the detail." },
            { title: "The 500KB target is preset", text: "Target size mode is enabled with 500KB filled in. Keep the output on WebP or JPEG for the best quality-per-KB." },
            { title: "Download and post", text: "Check the finished size next to the thumbnail and upload to your listing or form." },
          ]}
          introTitle="Why 500KB is the sweet spot for listings and uploads"
          intro={[
            "Most phone cameras produce 2–6MB photos — perfect for prints, heavy for the web. A 500KB target keeps the photo looking crisp on screen while cutting it to a tenth of the original, which is exactly what listing sites, property portals and customer-support forms ask for.",
            "At this budget the compression trade-off is mild: gentle JPEG or WebP encoding at a 500KB target is usually indistinguishable from the original at normal viewing sizes. If a platform allows 1MB or more and quality is paramount, you may not need to compress at all; for anything capped at 500KB, this preset hits the mark in one step.",
            "Batch workflows shine here too — drop a folder of listing photos and set one target for all of them, so every image on the page loads consistently. For web use you can also convert the results to WebP in the Image converter to shave off a little more weight.",
          ]}
          table={{
            title: "What actually fits inside 500KB",
            caption: "The friendly limit - most photos come out looking unchanged.",
            head: [
              "What you are uploading",
              "Typical size before",
              "What you get at 500KB",
            ],
            rows: [
              ["Property or listing photo (wide)", "2-6MB", "Fits and stays crisp on screen"],
              ["Product shot on a plain background", "1-3MB", "Fits with no visible loss"],
              ["Phone photo for a support ticket", "2-5MB", "Fits easily"],
              ["Detailed artwork, texture or pattern", "3-8MB", "Fits; fine texture softens slightly"],
              ["A photo already under 500KB", "Under 500KB", "Nothing to gain - skip the compressor"],
            ],
            note: "At half a megabyte the trade-off is mild: for most photos the result is hard to tell from the original at normal viewing size. If a platform counts bytes strictly, converting the result to WebP afterwards can shave off a little more.",
          }}
          faqs={[
            { question: "How do I compress an image to 500KB?", answer: "Use the tool above — the target size is already set to 500KB. Drop your photo, press the download button, and the compressor reduces the file to fit while keeping as much quality as possible. The exact size is shown next to each result." },
            { question: "Will 500KB look good on a listing site?", answer: "Yes. At 500KB, photos look sharp on screens at listing sizes — the compression is far below the threshold where viewers notice softness in normal use." },
            { question: "Should I use JPEG or WebP for a 500KB target?", answer: "Both work. WebP typically reaches the same quality in a slightly smaller file and is widely supported; JPEG is the safest choice for older portals and print shops. The tool can output either." },
            { question: "Can I compress a whole batch of photos to 500KB?", answer: "Absolutely — drop all the photos at once and each is compressed to the 500KB target with its own download button and size readout." },
            { question: "Is the tool free, and are my photos private?", answer: "Free, no watermarks and no accounts. All compression happens in your browser — the photos never leave your device." },
          ]}
          related={[
            { href: "/compress-image-to-200kb", label: "Compress image to 200KB", text: "A tighter preset for forms with stricter upload caps." },
            { href: "/image-converter", label: "Image converter", text: "Convert the result to WebP, PNG or JPG for any platform." },
            { href: "/image-resizer", label: "Image resizer", text: "Match exact pixel dimensions when a listing asks for them." },
          ]}
        >
          <ImageWorkflows initialMode="compress" headingLevel="h2" initialTargetKB={500} />
        </ToolLanding>
      </main>
      <Footer />
    </>
  );
}
