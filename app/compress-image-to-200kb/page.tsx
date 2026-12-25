import type { Metadata } from "next";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ToolLanding from "@/components/marketing/ToolLanding";
import ImageWorkflows from "@/components/tools/ImageWorkflows";

export const metadata: Metadata = {
  title: "Compress Image to 200KB Online - Free, Private & Fast",
  description: "Bring a photo, scan or certificate down to 200KB for admission forms, listings and portal uploads. Target-size compression runs in your browser - no uploads, no watermarks.",
  alternates: { canonical: "/compress-image-to-200kb" },
  openGraph: {
    title: "Compress Image to 200KB Online - Free, Private & Fast",
    description: "Bring a photo, scan or certificate down to 200KB for admission forms and portal uploads. Runs in your browser - no uploads.",
    url: "/compress-image-to-200kb",
    type: "website",
  },
};

export default function CompressTo200KbPage() {
  return (
    <>
      <Navbar />
      <main>
        <ToolLanding
          breadcrumb={[{ name: "Home", url: "/" }, { name: "Image compressor", url: "/image-compressor" }, { name: "Compress image to 200KB", url: "/compress-image-to-200kb" }]}
          eyebrow="Image compressor preset"
          title="Compress image to 200KB"
          lead="A 200KB cap is the comfortable middle of form uploads — admission portals, scholarship forms and document listings that want small files but decent quality. The compressor below starts at a 200KB target."
          trust={["Runs in your browser — images never upload", "No watermark added", "Batch compression supported"]}
          steps={[
            { title: "Add your images", text: "Drop photos, scanned certificates or screenshots. Several at once is fine — each is compressed to the same target." },
            { title: "The 200KB target is preset", text: "Target size mode is ready to go. For certificates and text-heavy scans, PNG output keeps the lettering sharp." },
            { title: "Download the results", text: "Every thumbnail shows its finished size, so you can confirm each file fits before uploading." },
          ]}
          introTitle="When to choose a 200KB target"
          intro={[
            "200KB is generous enough for a clear photograph and small enough for portals that watch their storage. Many admission and scholarship systems ask for exactly this kind of budget: a photo under 200KB, a signature or certificate under 100KB. Compressing at a defined target is far more reliable than saving at 60% quality and hoping.",
            "Scanned documents behave differently from photos. A page of black text on white paper compresses beautifully as JPEG but can develop halos around the lettering; if the scan is mostly text, try PNG output at the same target. Photographs should always use JPEG.",
            "If the portal lists several different limits — say 200KB for the photo and 100KB for the signature — run them through the compressor separately with different targets. The tool keeps your settings until you change them.",
          ]}
          table={{
            title: "What actually fits inside 200KB",
            caption: "At this budget the format matters more than the target.",
            head: [
              "What you are uploading",
              "Typical size before",
              "What you get at 200KB",
            ],
            rows: [
              ["Admission-form photograph", "1-4MB", "Fits with visible detail kept"],
              ["Scanned certificate page", "300KB-1.5MB", "Fits; JPG handles text-heavy pages well"],
              ["Document photographed by phone", "1-3MB", "Fits, but crop and straighten it first"],
              ["Product photo for a listing", "800KB-3MB", "Fits at good quality"],
              ["Wide landscape or group photo", "2-6MB", "Fits with slight softening at full zoom"],
            ],
            note: "Photographs belong in JPG. Pages that are mostly black text on white can look cleaner as PNG at the same 200KB, because JPEG puts faint halos around lettering.",
          }}
          faqs={[
            { question: "How do I compress an image to 200KB?", answer: "Drop the image into the tool above with the 200KB target preset, then press the download button. The output size is displayed next to the thumbnail so you can confirm it fits before uploading." },
            { question: "Is 200KB enough for a scanned certificate?", answer: "Usually yes. Scans of text-heavy pages compress very efficiently. If the text looks soft at 200KB, switch the output to PNG or raise the target slightly within whatever the form allows." },
            { question: "What is the best format for a 200KB upload?", answer: "JPEG for photos, PNG for scans with fine text or signatures. Both formats are accepted by virtually every upload portal." },
            { question: "Can I compress multiple files to 200KB at once?", answer: "Yes. Drop the whole batch; every image gets its own compressed download and size readout." },
            { question: "Do the images leave my device?", answer: "No — compression runs in your browser. Nothing is uploaded, stored or shared." },
          ]}
          related={[
            { href: "/compress-image-to-500kb", label: "Compress image to 500KB", text: "For portals with a larger 500KB allowance and near-original quality." },
            { href: "/compress-image-to-100kb", label: "Compress image to 100KB", text: "The classic application-form limit for photos and signatures." },
            { href: "/guides/compress-image-for-forms", label: "Guide: compress images for forms", text: "Avoid the rejection loop with a target-size workflow." },
          ]}
        >
          <ImageWorkflows initialMode="compress" headingLevel="h2" initialTargetKB={200} />
        </ToolLanding>
      </main>
      <Footer />
    </>
  );
}
