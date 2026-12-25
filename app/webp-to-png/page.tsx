import type { Metadata } from "next";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ToolLanding from "@/components/marketing/ToolLanding";
import ImageWorkflows from "@/components/tools/ImageWorkflows";

export const metadata: Metadata = {
  title: "WebP to PNG - Convert WebP Images Online, Free & Private",
  description: "Turn WebP files into PNGs for editors, forms and tools that don't accept WebP. Keeps transparency, processes in your browser - no uploads, no watermarks.",
  alternates: { canonical: "/webp-to-png" },
  openGraph: {
    title: "WebP to PNG - Convert WebP Images Online, Free & Private",
    description: "Turn WebP files into PNGs for editors and forms that don't accept WebP. Processes in your browser - no uploads.",
    url: "/webp-to-png",
    type: "website",
  },
};

export default function WebpToPngPage() {
  return (
    <>
      <Navbar />
      <main>
        <ToolLanding
          breadcrumb={[{ name: "Home", url: "/" }, { name: "Image converter", url: "/image-converter" }, { name: "WebP to PNG", url: "/webp-to-png" }]}
          eyebrow="Image converter preset"
          title="WebP to PNG"
          lead="WebP is everywhere on the web now — and that is exactly the problem when a form, editor or print tool says it only takes PNG. The converter below is preset to PNG output: drop your WebP files and download."
          trust={["Transparency is preserved", "Runs in your browser — images never upload", "Batch conversion supported"]}
          steps={[
            { title: "Drop your WebP files", text: "Right-click → Save as on most web images gives you a WebP. Bring them all here at once." },
            { title: "Output is preset to PNG", text: "PNG output is selected already. Use the SVG option instead if you need a vector export of flat artwork." },
            { title: "Download the PNGs", text: "Each file converts independently with a download button and live size estimate." },
          ]}
          introTitle="When a WebP file just won't do"
          intro={[
            "WebP compresses images remarkably well, which is why sites use it. But the format support story outside browsers is patchy: some upload forms, design tools, older software and print kiosks still reject it or open it as a blank file. Converting to PNG solves the compatibility problem in one step.",
            "PNG is lossless — the conversion keeps every pixel, including transparent regions that logos, stickers and UI screenshots rely on. That transparency is the main reason to prefer PNG over JPG here: JPG cannot store it.",
            "The trade-off is size. PNG files are much larger than their WebP originals — which is fine for editing and uploads, but if a form complains about the size afterwards, run the PNG through the compressor to a target like 200KB.",
          ]}
          table={{
            title: "What changes when WebP becomes PNG",
            caption: "A compatibility conversion, not a size one.",
            head: [
              "Property",
              "WebP (your input)",
              "PNG (the output)",
            ],
            rows: [
              ["Transparency", "Supported", "Supported - kept"],
              ["File size", "Reference", "Typically 2-4x larger"],
              ["Visible detail", "Reference", "Unchanged - nothing is lost in the re-encode"],
              ["Compatibility", "Wide, but not everywhere", "Universal - every editor and print shop opens PNG"],
              ["Best use", "Web display", "Editing, older software, print shops"],
            ],
            note: "If the only goal is a smaller file, keep the WebP and do not convert. This page exists for the tools that cannot read WebP.",
          }}
          faqs={[
            { question: "How do I convert WebP to PNG for free?", answer: "Drop WebP files into the converter above with PNG output preset and download the results. It is free, unlimited and requires no account." },
            { question: "Will the converted PNG keep transparency?", answer: "Yes. PNG stores transparency natively, so any transparent areas in the WebP — logos, stickers, screenshots — survive the conversion." },
            { question: "Do I lose quality converting WebP to PNG?", answer: "No. PNG output is lossless: every pixel of the decoded WebP is preserved exactly. The file just gets bigger, which is the nature of PNG." },
            { question: "Why are the PNG files so much bigger than the WebP?", answer: "WebP uses aggressive compression; PNG prioritises fidelity and compatibility. If the PNG is too large for an upload form, compress it to a target size afterwards." },
            { question: "Are my images uploaded anywhere?", answer: "No — conversion runs entirely in your browser and the files never leave your device." },
          ]}
          related={[
            { href: "/png-to-webp", label: "PNG to WebP", text: "Going the other way — shrink PNGs into web-friendly WebP files." },
            { href: "/compress-image-to-200kb", label: "Compress image to 200KB", text: "Shrink the converted PNG when a form caps the upload size." },
            { href: "/image-converter", label: "Image converter", text: "Every supported format pair in one workspace." },
          ]}
        >
          <ImageWorkflows initialMode="convert" headingLevel="h2" initialFormat="image/png" />
        </ToolLanding>
      </main>
      <Footer />
    </>
  );
}
