import type { Metadata } from "next";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ToolLanding from "@/components/marketing/ToolLanding";
import ImageWorkflows from "@/components/tools/ImageWorkflows";

export const metadata: Metadata = {
  title: "JPG to PNG - Convert JPG Images Online, Free & Private",
  description: "Convert JPG photos into PNG files for editing, transparency work and tools that require PNG. Processed in your browser - no uploads, no watermarks.",
  alternates: { canonical: "/jpg-to-png" },
  openGraph: {
    title: "JPG to PNG - Convert JPG Images Online, Free & Private",
    description: "Convert JPG photos into PNG files for editing and tools that require PNG. Processes in your browser - no uploads.",
    url: "/jpg-to-png",
    type: "website",
  },
};

export default function JpgToPngPage() {
  return (
    <>
      <Navbar />
      <main>
        <ToolLanding
          breadcrumb={[{ name: "Home", url: "/" }, { name: "Image converter", url: "/image-converter" }, { name: "JPG to PNG", url: "/jpg-to-png" }]}
          eyebrow="Image converter preset"
          title="JPG to PNG"
          lead="Some tools insist on PNG — design apps, certain upload forms, game engines and print kiosks. The converter below is preset to PNG output: drop your JPGs and download files that pass the check."
          trust={["Runs in your browser — images never upload", "Batch conversion supported", "Free, no watermarks"]}
          steps={[
            { title: "Drop your JPG photos", text: "One or many. The originals stay untouched — conversions download as new PNG files." },
            { title: "Output is preset to PNG", text: "PNG is selected already. Nothing else to configure unless you want a different size afterwards." },
            { title: "Download the PNGs", text: "Each image converts with its own button and a live size estimate." },
          ]}
          introTitle="What changes when a JPG becomes a PNG"
          intro={[
            "JPG is a lossy format: every save discards a little image data to keep files small. PNG is lossless — once a JPG is converted to PNG, further edits and re-saves stop eroding the image. That makes PNG the right working format before a round of edits in a design tool.",
            "One honest caveat: converting cannot restore detail the JPG already discarded, and PNG files are much larger than the JPGs they come from. If a form demands “PNG under 200KB”, convert first and then compress to the target — the two steps work well together.",
            "Also note JPG cannot store transparency. Converting a photo to PNG does not make its background transparent; for that you need the background remover, which produces a transparent PNG directly.",
          ]}
          table={{
            title: "What changes when JPG becomes PNG",
            caption: "This conversion buys compatibility and lossless editing, never detail.",
            head: [
              "Property",
              "JPG (your input)",
              "PNG (the output)",
            ],
            rows: [
              ["Transparency", "Not available", "Not added - the file stays opaque"],
              ["File size", "Reference", "Typically 3-10x larger"],
              ["Detail recovered", "Reference", "None - the PNG is an exact copy of a lossy image"],
              ["Repeated editing", "Degrades on each save", "Safe to re-save without further loss"],
              ["Best use", "Photos", "Editing sessions, archives, tools that demand PNG"],
            ],
            note: "Converting to PNG cannot bring back detail the JPG already threw away. It is worth doing when a tool demands PNG, or when you plan several rounds of editing.",
          }}
          faqs={[
            { question: "How do I convert JPG to PNG for free?", answer: "Drop JPG files into the converter above — PNG output is preset — and download the results. Free, unlimited and no account needed." },
            { question: "Does JPG to PNG improve image quality?", answer: "It stops further loss: the PNG is a lossless copy of what the JPG contains. It cannot recover detail already discarded by earlier JPG compression." },
            { question: "Why is the PNG bigger than my JPG?", answer: "PNG stores every pixel without compression loss, so files run larger. If an upload form caps the size, compress the PNG to a target like 200KB afterwards." },
            { question: "Can I make the background transparent this way?", answer: "No — JPG has no transparency channel and conversion cannot invent one. Use the background remover tool to cut out the subject and export a transparent PNG." },
            { question: "Are my photos uploaded anywhere?", answer: "No. Conversion happens locally in your browser; the photos never leave your device." },
          ]}
          related={[
            { href: "/png-to-webp", label: "PNG to WebP", text: "Shrink PNG files into modern web images." },
            { href: "/compress-image-to-200kb", label: "Compress image to 200KB", text: "Meet upload limits with the converted PNG." },
            { href: "/background-remover", label: "Background remover", text: "Cut out the subject and export a true transparent PNG." },
          ]}
        >
          <ImageWorkflows initialMode="convert" headingLevel="h2" initialFormat="image/png" />
        </ToolLanding>
      </main>
      <Footer />
    </>
  );
}
