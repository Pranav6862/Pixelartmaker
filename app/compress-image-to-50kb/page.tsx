import type { Metadata } from "next";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ToolLanding from "@/components/marketing/ToolLanding";
import ImageWorkflows from "@/components/tools/ImageWorkflows";

export const metadata: Metadata = {
  title: "Compress Image to 50KB Online - Free, Private & Fast",
  description: "Shrink a photo or scan to 50KB for email attachments and the smallest upload limits. Target-size compression runs in your browser - no uploads, no watermarks.",
  alternates: { canonical: "/compress-image-to-50kb" },
  openGraph: {
    title: "Compress Image to 50KB Online - Free, Private & Fast",
    description: "Shrink a photo or scan to 50KB for email attachments and the smallest upload limits. Runs in your browser - no uploads.",
    url: "/compress-image-to-50kb",
    type: "website",
  },
};

export default function CompressTo50KbPage() {
  return (
    <>
      <Navbar />
      <main>
        <ToolLanding
          breadcrumb={[{ name: "Home", url: "/" }, { name: "Image compressor", url: "/image-compressor" }, { name: "Compress image to 50KB", url: "/compress-image-to-50kb" }]}
          eyebrow="Image compressor preset"
          title="Compress image to 50KB"
          lead="The tightest upload limit in common use — old portals, email forms and thumbnail slots that cap files at 50KB. The compressor below is already set to a 50KB target size: drop an image and download the result."
          trust={["Runs in your browser — images never upload", "No watermark added", "Works with JPG, PNG, WebP and HEIC photos"]}
          steps={[
            { title: "Drop your image", text: "Drag one or several photos or scans onto the tool. Batches are processed together." },
            { title: "The 50KB target is preset", text: "Target size mode is enabled with 50KB filled in. Change the format to JPG for the smallest files." },
            { title: "Download and check", text: "Each result shows its real size next to the thumbnail. If a form rejects it, nudge the target down a little and try again." },
          ]}
          introTitle="Why 50KB is the tightest common limit"
          intro={[
            "Most modern upload forms accept photos up to 200KB or 500KB, but a stubborn set of email forms, legacy government portals and school systems still reject anything above 50KB. At that budget, the compressor has to trade detail for size — which is why it measures the actual output size instead of guessing a quality percentage.",
            "For 50KB targets, output as JPEG: it keeps photos readable at small sizes far better than PNG. If the form also asks for specific pixel dimensions, resize first in the Image resizer or crop precisely with the Image cropper, then come back and compress — keeping the aspect ratio consistent avoids rejections.",
            "Not every site needs to be this strict. If yours allows 100KB or more, use the 100KB preset instead — you will see noticeably better quality for the same photo.",
          ]}
          table={{
            title: "What actually fits inside 50KB",
            caption: "Ordinary real-world uploads, and what a 50KB target leaves you with.",
            head: [
              "What you are uploading",
              "Typical size before",
              "What you get at 50KB",
            ],
            rows: [
              ["Passport-style portrait (3.5 x 4.5 cm)", "150-400KB", "Fits with face detail intact"],
              ["Signature on plain white paper", "40-200KB", "Fits with room to spare"],
              ["ID, certificate or marksheet scan", "200-800KB", "Fits as JPG; a PNG version may overshoot"],
              ["Full 12-megapixel phone photo", "2-4MB", "Fits only after a strong downscale - expect softness"],
              ["Screenshot of an online form", "100-600KB", "Fits once the width is reduced; text stays readable"],
            ],
            note: "These are ranges from ordinary files, not guarantees - a busy, detailed photo compresses worse than a plain one. The size printed next to each result in the tool above is the real number.",
          }}
          faqs={[
            { question: "How do I reduce an image to exactly 50KB?", answer: "Use the Target size setting in the tool above — it is preset to 50KB. Drop your image, press the download button, and the tool compresses until the output lands at or just under 50KB. The real size is shown next to each result." },
            { question: "Will my photo still look good at 50KB?", answer: "Photos with simple backgrounds and small display sizes stay clear; detailed, large photos lose some sharpness. If quality matters more than the limit, ask whether the form accepts 100KB — the difference is visible." },
            { question: "What image format should I use for a 50KB limit?", answer: "JPEG. It reaches small sizes much more efficiently than PNG, and every upload form accepts it. The compressor can output JPEG from any input, including PNG screenshots and iPhone HEIC photos." },
            { question: "Are my photos uploaded anywhere?", answer: "No. Compression happens entirely in your browser with JavaScript — the images never leave your device, so nothing is stored or scanned on a server." },
            { question: "Can I compress several images to 50KB at once?", answer: "Yes. Drop a batch and every image is compressed to the same target, with individual download buttons per result." },
          ]}
          related={[
            { href: "/compress-image-to-100kb", label: "Compress image to 100KB", text: "The most popular form-upload limit — better quality for the same photo." },
            { href: "/image-converter", label: "Image converter", text: "Switch between JPG, PNG and WebP before or after compressing." },
            { href: "/guides/compress-image-for-forms", label: "Guide: compress images for forms", text: "Step-by-step help for online applications that reject oversized uploads." },
          ]}
        >
          <ImageWorkflows initialMode="compress" headingLevel="h2" initialTargetKB={50} />
        </ToolLanding>
      </main>
      <Footer />
    </>
  );
}
