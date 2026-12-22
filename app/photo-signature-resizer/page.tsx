import type { Metadata } from "next";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ToolLanding from "@/components/marketing/ToolLanding";
import PhotoSignatureResizer from "@/components/tools/PhotoSignatureResizer";

export const metadata: Metadata = {
  title: "Photo & Signature Resizer - Exact Pixel Sizes for Exam Forms",
  description: "Resize photos and signatures to the exact pixels Indian application forms ask for - passport, exam photo and signature presets, white padding, and photo.jpg / signature.jpg naming. Free and private.",
  alternates: { canonical: "/photo-signature-resizer" },
  openGraph: {
    title: "Photo & Signature Resizer - Exact Pixel Sizes for Exam Forms",
    description: "Resize photos and signatures to the exact pixels application forms ask for. Free and processed in your browser.",
    url: "/photo-signature-resizer",
    type: "website",
  },
};

export default function PhotoSignatureResizerPage() {
  return (
    <>
      <Navbar />
      <main>
        <ToolLanding
          breadcrumb={[{ name: "Home", url: "/" }, { name: "Image resizer", url: "/image-resizer" }, { name: "Photo & signature resizer", url: "/photo-signature-resizer" }]}
          eyebrow="Form photo tool"
          title="Photo and signature resizer"
          lead="Application forms reject photos that are one pixel off. This tool resizes your photo or signature to the exact dimensions Indian exam and application forms ask for — with white padding, a KB size check, and the file name the form expects."
          trust={["Presets for passport, exam photo and signature", "Runs in your browser — images never upload", "Exports photo.jpg / signature.jpg like UPSC expects"]}
          steps={[
            { title: "Drop your photo or signature", text: "Start from the clearest original — not an already-compressed copy." },
            { title: "Pick the preset", text: "Passport 413×531, exam photo 550×550, signature 350×350 — or enter custom pixels. Fit + white padding keeps the whole image." },
            { title: "Check the size and download", text: "The live readout shows the exact output pixels and file size; set a KB limit and quality is tuned to fit." },
          ]}
          introTitle="Built around what forms actually ask for"
          intro={[
            "Exam commissions publish precise upload rules, and the numbers repeat across notices. The UPSC Civil Services 2026 instructions, for example, ask for a colour JPG photo of 20–200KB with your face covering three quarters of the frame on a plain white background, and a signature scanned at 350–500 pixels per side and 20–100KB. Passport-style uploads commonly want 3.5 × 4.5 cm — 413 × 531 pixels at 300 DPI.",
            "The presets already include those numbers, and the export carries the file name the form expects: photo.jpg for photographs and signature.jpg for signatures, exactly as the UPSC upload page demands. Fit + white padding keeps the entire photo and still matches the exact dimensions, so nothing important gets cropped away.",
            "Always verify your own form's notification — ranges differ between exams, and the official notice is what counts. For the size rules in detail, read the guide to photo and signature sizes; if the form also caps the file size, this tool's max-size setting tunes the JPEG quality to fit while keeping the dimensions exact.",
          ]}
          faqs={[
            { question: "What size should a photo be for Indian exam forms?", answer: "Common requirements: 550–1000 pixels square for exam photos and 3.5 × 4.5 cm (413 × 531 px) for passport-style uploads, as JPGs of roughly 20–200 KB on a plain white background. Signatures are usually 350–500 pixels per side at 10–100 KB. The presets here match those numbers — but always check your form's official instructions." },
            { question: "How do I resize a photo to exact pixel dimensions?", answer: "Drop the photo into the tool, pick the preset (or type custom pixels), and the preview shows the exact output — 550 × 550, 413 × 531 or whatever your form demands. Fit + white padding keeps the whole photo; Fill and crop makes it fill the frame. Download when the readout matches the form's limits." },
            { question: "Why does the tool add white padding?", answer: "Forms require exact pixel dimensions, and most photos aren't that exact ratio. Padding on white keeps the entire photo undistorted while landing precisely on the required size — and plain white is the background forms ask for anyway." },
            { question: "What file name should photo.jpg and signature.jpg have?", answer: "Some portals — notably UPSC — require the exact names photo and signature. This tool exports those names automatically for the photo and signature presets, so the upload passes without renaming." },
            { question: "How do I meet the form's KB limit?", answer: "Type the limit into the max-file-size field — say 100 for a 20–200 KB photo. Quality is tuned automatically so the JPEG fits while the dimensions stay exact, and the readout confirms it." },
            { question: "Are my photos uploaded anywhere?", answer: "No. Everything runs in your browser — the photo never leaves your device, which matters when the image is going onto an official application." },
          ]}
          related={[
            { href: "/guides/photo-and-signature-size", label: "Photo & signature size guide", text: "The rules behind the presets — common limits, worked examples and a checklist that helps avoid rejected uploads." },
            { href: "/compress-image-to-100kb", label: "Compress image to 100KB", text: "For size limits this tool's max-size field doesn't cover — free target-size compression." },
            { href: "/image-cropper", label: "Image cropper", text: "Need to reframe first? Set exact crop bounds, rotate and flip." },
          ]}
        >
          <PhotoSignatureResizer headingLevel="h2" />
        </ToolLanding>
      </main>
      <Footer />
    </>
  );
}
