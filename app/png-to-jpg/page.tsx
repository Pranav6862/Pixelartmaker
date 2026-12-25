import type { Metadata } from "next";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ToolLanding from "@/components/marketing/ToolLanding";
import ImageWorkflows from "@/components/tools/ImageWorkflows";

export const metadata: Metadata = {
  title: "PNG to JPG - Convert PNG Images Online, Free & Private",
  description: "Turn PNG files into JPGs for forms, printers and tools that only accept JPG. Free, batch-friendly and processed in your browser - your images never upload.",
  alternates: { canonical: "/png-to-jpg" },
  openGraph: {
    title: "PNG to JPG - Convert PNG Images Online, Free & Private",
    description: "Turn PNG files into JPGs every form and printer accepts. Processed in your browser - images never upload.",
    url: "/png-to-jpg",
    type: "website",
  },
};

export default function PngToJpgPage() {
  return (
    <>
      <Navbar />
      <main>
        <ToolLanding
          breadcrumb={[{ name: "Home", url: "/" }, { name: "Image converter", url: "/image-converter" }, { name: "PNG to JPG", url: "/png-to-jpg" }]}
          eyebrow="Image converter preset"
          title="PNG to JPG"
          lead="PNG keeps every pixel — and every kilobyte. When a form, printer or older tool insists on JPG, the converter below is preset to JPG output: drop your PNGs and download photos that pass everywhere."
          trust={["Runs in your browser — images never upload", "Batch conversion supported", "Free, no watermarks"]}
          steps={[
            { title: "Drop your PNG files", text: "Screenshots, exports, downloads — one or many at a time." },
            { title: "Output is preset to JPG", text: "JPG is selected already. Quality 90+ keeps photos visually identical; transparent areas become white." },
            { title: "Download the JPGs", text: "Each file converts with its own button and a live size estimate." },
          ]}
          introTitle="Why convert PNG to JPG"
          intro={[
            "Two reasons drive almost every PNG to JPG conversion: compatibility and size. Upload forms, print kiosks, office software and some older tools still ask for JPG by name, and a JPG of the same photo is often five to ten times smaller than a PNG — because PNG stores lossless pixels while JPG compresses the way a camera does.",
            "The one thing to watch is transparency. PNG can hold transparent regions; JPG cannot, so the converter flattens them onto a white background — the tool warns you before you download. If the image is a logo, sticker or UI element that needs its transparency, keep it as PNG (or convert to WebP) instead.",
            "For photos and screenshots destined for an upload form, convert first and then compress to the exact limit — the two steps combine well. If you need to go the other direction later, the JPG to PNG converter is one click away.",
          ]}
          table={{
            title: "What changes when PNG becomes JPG",
            caption: "The size win is real, and so is the transparency warning.",
            head: [
              "Property",
              "PNG (your input)",
              "JPG (the output)",
            ],
            rows: [
              ["Transparency", "Supported", "Flattened onto white"],
              ["File size", "Reference", "Often 5-10x smaller for photos"],
              ["Letter and line edges", "Razor sharp", "Slight ringing at low quality; clean at 90 or above"],
              ["Repeated editing", "Safe, lossless", "Degrades a little on every save"],
              ["Best use", "Screenshots, logos, line art", "Photos, form uploads, scans"],
            ],
            note: "The tool shows a note before download when transparency is about to be flattened. If the transparent area matters, keep the PNG or convert to WebP instead.",
          }}
          faqs={[
            { question: "How do I convert PNG to JPG for free?", answer: "Drop PNG files into the converter above — JPG output is already selected — and download the results. Free, unlimited and no account needed." },
            { question: "Will I lose quality converting PNG to JPG?", answer: "JPG is a lossy format, so the conversion discards some data — but at quality 90 or above, the difference on photos and screenshots is imperceptible. The PNG itself is never changed." },
            { question: "What happens to transparent backgrounds?", answer: "They are flattened onto white, since JPG has no transparency channel. The tool shows a note when the selected format flattens, so there are no surprises." },
            { question: "Why is the JPG so much smaller than my PNG?", answer: "PNG stores every pixel losslessly; JPG compresses perceptually, which photos tolerate extremely well. That is exactly why forms and cameras settled on JPG." },
            { question: "Can I convert the JPG back to PNG?", answer: "Yes, with the JPG to PNG converter — but the quality already discarded by the JPG cannot be restored, and the file will grow. Convert to PNG only when a tool demands it." },
            { question: "Are my images uploaded anywhere?", answer: "No. Conversion happens entirely in your browser and the files never leave your device." },
          ]}
          related={[
            { href: "/jpg-to-png", label: "JPG to PNG", text: "The reverse conversion when a tool demands PNG." },
            { href: "/png-to-webp", label: "PNG to WebP", text: "Shrink PNGs into modern web images — transparency kept." },
            { href: "/compress-image-to-200kb", label: "Compress image to 200KB", text: "Meet upload limits with the converted JPG." },
          ]}
        >
          <ImageWorkflows initialMode="convert" headingLevel="h2" initialFormat="image/jpeg" />
        </ToolLanding>
      </main>
      <Footer />
    </>
  );
}
