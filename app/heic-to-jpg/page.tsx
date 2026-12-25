import type { Metadata } from "next";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ToolLanding from "@/components/marketing/ToolLanding";
import ImageWorkflows from "@/components/tools/ImageWorkflows";

export const metadata: Metadata = {
  title: "HEIC to JPG - Convert iPhone Photos Online, Free & Private",
  description: "Convert iPhone HEIC photos to JPG in your browser - no upload, no software. Batch up to 10 files from iCloud, AirDrop or a camera roll and keep the originals untouched.",
  alternates: { canonical: "/heic-to-jpg" },
  openGraph: {
    title: "HEIC to JPG - Convert iPhone Photos Online, Free & Private",
    description: "iPhone HEIC photos, converted to JPG right in your browser. Private, batch-friendly, nothing to install.",
    url: "/heic-to-jpg",
    type: "website",
  },
};

export default function HeicToJpgPage() {
  return (
    <>
      <Navbar />
      <main>
        <ToolLanding
          breadcrumb={[{ name: "Home", url: "/" }, { name: "Image converter", url: "/image-converter" }, { name: "HEIC to JPG", url: "/heic-to-jpg" }]}
          eyebrow="Image converter preset"
          title="HEIC to JPG"
          lead="iPhones save photos as HEIC — great for storage, rejected by half the web. The converter below is preset to JPG output: drop your HEIC photos and download images that every form, browser and printer accepts."
          trust={["Runs in your browser — photos never upload", "Batch conversion supported", "Camera metadata stripped in the copy"]}
          steps={[
            { title: "Drop your HEIC photos", text: "Straight from the iPhone, the Files app or your synced folder. Several at once is fine." },
            { title: "Output is preset to JPG", text: "The format selector already shows JPG. Adjust quality if you want smaller files — quality 80–95 is visually safe." },
            { title: "Download the JPGs", text: "Each photo converts on its own with a download button and a live size estimate." },
          ]}
          introTitle="Why iPhone photos become HEIC — and why sites reject them"
          intro={[
            "HEIC (High Efficiency Image Container) stores photos at half the size of JPEG with the same quality, which is why Apple made it the iPhone default. The catch: many upload forms, older Android browsers, Windows tools and print-shop kiosks still only accept JPEG, so the photo is refused or fails to upload.",
            "Converting to JPG re-encodes the picture into the universal format. The copy produced here also drops camera metadata (the embedded location and device details in every phone photo) — a small privacy win before you upload a photo to an application form.",
            "If the form also caps the file size — a common pairing is “JPG, 20–200KB” — run the converted JPG through the compressor to 100KB afterwards. HEIC inputs are accepted directly there too.",
          ]}
          table={{
            title: "What changes when HEIC becomes JPG",
            caption: "What the conversion keeps, what it drops, and what it costs.",
            head: [
              "Property",
              "HEIC (your input)",
              "JPG (the output)",
            ],
            rows: [
              ["Transparency", "Rarely used in phone photos", "Not supported - flattened onto white"],
              ["File size", "Smaller at the same visual quality", "Roughly 1.5-2x larger"],
              ["Location and device metadata", "Embedded by the camera", "Removed by the re-encode"],
              ["Software support", "Limited outside Apple devices", "Accepted everywhere"],
              ["Visible quality", "Reference", "The same at quality 90 or above"],
              ["Live Photo or animation", "Possible", "First frame only"],
            ],
            note: "Conversion never improves a photo, it only makes it openable. Keep the original HEIC as your archive copy and upload the JPG.",
          }}
          faqs={[
            { question: "What is a HEIC file?", answer: "HEIC is the photo format iPhones have used since iOS 11. It keeps quality high at small file sizes, but many websites and forms still only accept JPEG — which is why photos need converting." },
            { question: "How do I convert HEIC to JPG for free?", answer: "Drop the HEIC photos into the converter above — JPG output is already selected — and download the results. No account, no watermark, no limit on the number of conversions." },
            { question: "Do my photos get uploaded to a server?", answer: "No. Conversion runs in your browser with local JavaScript — the photos never leave your device, which is also why there is no wait for uploads." },
            { question: "Will I lose quality when converting HEIC to JPG?", answer: "JPG is slightly less efficient than HEIC, but at quality 90 or above the difference is imperceptible. The default settings favour a clean, universally compatible result." },
            { question: "Can I convert several HEIC photos at once?", answer: "Yes — drop a batch and convert every photo together, each with its own download button and size readout." },
            { question: "Does this remove location data from my photos?", answer: "Yes. The converted JPG is a fresh re-encode without the camera's embedded metadata, including GPS location." },
          ]}
          related={[
            { href: "/compress-image-to-100kb", label: "Compress image to 100KB", text: "The usual next step: fit the converted JPG to a form's size limit." },
            { href: "/image-converter", label: "Image converter", text: "The full converter — JPG, PNG, WebP and more in both directions." },
            { href: "/avif-to-jpg", label: "AVIF to JPG", text: "Another modern format that often needs converting to JPG." },
          ]}
        >
          <ImageWorkflows initialMode="convert" headingLevel="h2" initialFormat="image/jpeg" />
        </ToolLanding>
      </main>
      <Footer />
    </>
  );
}
