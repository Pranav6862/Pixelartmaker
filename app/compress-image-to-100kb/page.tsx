import type { Metadata } from "next";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ToolLanding from "@/components/marketing/ToolLanding";
import ImageWorkflows from "@/components/tools/ImageWorkflows";

export const metadata: Metadata = {
  title: "Compress Image to 100KB Online - Free, Private & Fast",
  description: "Shrink a photo or signature scan to 100KB for job forms, exam applications and profile uploads. Target-size compression runs in your browser - no uploads, no watermarks.",
  alternates: { canonical: "/compress-image-to-100kb" },
  openGraph: {
    title: "Compress Image to 100KB Online - Free, Private & Fast",
    description: "Shrink a photo or signature scan to 100KB for job forms and exam applications. Runs in your browser - no uploads.",
    url: "/compress-image-to-100kb",
    type: "website",
  },
};

export default function CompressTo100KbPage() {
  return (
    <>
      <Navbar />
      <main>
        <ToolLanding
          breadcrumb={[{ name: "Home", url: "/" }, { name: "Image compressor", url: "/image-compressor" }, { name: "Compress image to 100KB", url: "/compress-image-to-100kb" }]}
          eyebrow="Image compressor preset"
          title="Compress image to 100KB"
          lead="The most common upload limit on application forms — job portals, exam registrations and profile photos that cap files at 100KB. The compressor below is already set to a 100KB target: drop your photo and download."
          trust={["Runs in your browser — images never upload", "No watermark added", "Handles photos, signatures and scans"]}
          steps={[
            { title: "Drop your photo or scan", text: "Drag the original file onto the tool. Start from the best copy you have — the clearer the input, the clearer the 100KB result." },
            { title: "The 100KB target is preset", text: "Target size mode is enabled with 100KB filled in, and the output defaults to WebP or JPG. Pick JPG if the form demands it." },
            { title: "Download and submit", text: "Check the size shown next to the thumbnail matches the form's limit, then upload. If it rejects the file, adjust the target a little below the cap." },
          ]}
          introTitle="Built for forms that reject oversized uploads"
          intro={[
            "An astonishing number of online applications — from exam registrations to job portals and passport-adjacent services — ask for a photograph or signature between 20KB and 100KB. The upper limit is easy to hit with a modern phone photo (often 2–5MB), which is why files get rejected at the last step of an application.",
            "The tool measures the actual output and compresses toward your target, so you get a file that fits rather than a guess. For photographs, JPEG output gives the best quality-per-kilobyte; for sharp signature scans with black-on-white line work, PNG at a modest target keeps edges crisp.",
            "If the form specifies pixel dimensions or a background too, see our guide to photo and signature sizes for online applications — it covers cropping, sizing and the exact steps that avoid rejection.",
          ]}
          table={{
            title: "What actually fits inside 100KB",
            caption: "The uploads that usually arrive at a 100KB limit, and how they behave.",
            head: [
              "What you are uploading",
              "Typical size before",
              "What you get at 100KB",
            ],
            rows: [
              ["Photograph for an exam or job form", "300KB-4MB", "Fits comfortably, face detail kept"],
              ["Signature strip (about 140 x 60 px)", "20-150KB", "Aim for 20-50KB - some forms reject files that are too small"],
              ["Left thumb impression scan", "50-300KB", "Fits as JPG; the ridges stay visible"],
              ["Full-resolution phone photo", "2-5MB", "Fits, but reduce the dimensions first or it looks soft"],
              ["Scanned marksheet or certificate page", "400KB-1MB", "Fits as JPG; text stays legible"],
            ],
            note: "Many forms set both a floor and a ceiling - 20KB to 100KB is common. Check the floor too, because an undersized file is rejected as often as an oversized one.",
          }}
          faqs={[
            { question: "How do I compress a photo to 100KB?", answer: "Drop the photo into the tool above — the target size is already set to 100KB. Press the download button and the image is compressed until it fits the limit. The actual size appears next to the result thumbnail." },
            { question: "Is 100KB enough for a passport-style photo?", answer: "Yes. Most forms that ask for a 20–200KB or 20–100KB photo are happy with a 100KB JPEG at typical passport dimensions. Keep the face clear and well lit, and always follow the specific instructions on your form." },
            { question: "My form says 20KB minimum and 100KB maximum — what should I aim for?", answer: "Aim for the middle, around 50–70KB. If the output lands under the minimum, raise the target slightly; if it is over, lower it. Target size mode makes this a one-number adjustment." },
            { question: "Does this work on iPhone HEIC photos?", answer: "Yes — HEIC and HEIF photos are decoded and can be compressed to 100KB like any other image. If you need the original converted first, use the dedicated HEIC to JPG page." },
            { question: "Will compressing to 100KB reduce the pixel dimensions?", answer: "No. Compression changes how the pixels are stored, not how many there are. If the form also requires specific dimensions, resize or crop the image first, then compress." },
            { question: "Is it free and private?", answer: "Yes. Everything runs locally in your browser — no uploads, no accounts, no watermarks on your downloads." },
          ]}
          related={[
            { href: "/compress-image-to-200kb", label: "Compress image to 200KB", text: "For forms with a 200KB cap — noticeably better photo quality." },
            { href: "/guides/photo-and-signature-size", label: "Photo & signature size guide", text: "Common size and dimension rules for Indian application forms, explained." },
            { href: "/heic-to-jpg", label: "HEIC to JPG converter", text: "Convert iPhone photos first if a form refuses the HEIC file entirely." },
          ]}
        >
          <ImageWorkflows initialMode="compress" headingLevel="h2" initialTargetKB={100} />
        </ToolLanding>
      </main>
      <Footer />
    </>
  );
}
