import type { Metadata } from "next";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ToolLanding from "@/components/marketing/ToolLanding";
import ImageWorkflows from "@/components/tools/ImageWorkflows";

export const metadata: Metadata = {
  title: "PNG to WebP — Convert PNG Images Online, Free & Private",
  description: "Turn heavy PNG files into lightweight WebP for faster websites and listings — transparency kept. Converted in your browser, no uploads, no watermarks.",
  alternates: { canonical: "/png-to-webp" },
  openGraph: {
    title: "PNG to WebP — Convert PNG Images Online, Free & Private",
    description: "Turn heavy PNG files into lightweight WebP for faster websites. Converted in your browser — no uploads.",
    url: "/png-to-webp",
    type: "website",
  },
};

export default function PngToWebpPage() {
  return (
    <>
      <Navbar />
      <main>
        <ToolLanding
          breadcrumb={[{ name: "Home", url: "/" }, { name: "Image converter", url: "/image-converter" }, { name: "PNG to WebP", url: "/png-to-webp" }]}
          eyebrow="Image converter preset"
          title="PNG to WebP"
          lead="PNGs are crisp — and heavy. WebP keeps the same pixels (and the transparency) at a fraction of the weight, which is why the web switched to it. The converter below is preset to WebP output."
          trust={["Transparency is preserved", "Runs in your browser — images never upload", "Batch conversion supported"]}
          steps={[
            { title: "Drop your PNG files", text: "Logos, screenshots, stickers, exported artwork — anything PNG." },
            { title: "Output is preset to WebP", text: "WebP is selected already; quality 90+ keeps results visually identical to the PNG." },
            { title: "Download the WebPs", text: "Each file converts with its own button and a size estimate you can compare against the original." },
          ]}
          introTitle="The fastest way to lighten a page of images"
          intro={[
            "Page speed is image weight: PNG screenshots and product shots are often the heaviest files a site serves. Switching them to WebP commonly cuts the transfer by 25–35% at visually identical quality — one of the cheapest performance wins available, and it matters for both visitors on mobile data and search rankings.",
            "Transparency survives the conversion, so logos and cut-out product photos keep their transparent backgrounds. Unlike JPG, WebP has a real alpha channel.",
            "Keep the PNG originals as your masters — WebP is a delivery format. The one place to think twice is print: most print shops and some legacy tools want PNG or TIFF, so convert copies for the web and upload the originals to print. If a form accepts WebP but caps the size, the WebP output is usually already comfortably small.",
          ]}
          faqs={[
            { question: "How do I convert PNG to WebP for free?", answer: "Drop PNG files into the converter above — WebP output is preset — and download the results. It is free, unlimited and runs without an account." },
            { question: "Is WebP quality as good as PNG?", answer: "Visually, yes at high quality settings: WebP's lossless mode preserves every pixel, and even lossy WebP at quality 90+ is indistinguishable from the PNG on screen, at a much smaller size." },
            { question: "Will my logo's transparency survive?", answer: "Yes. WebP keeps the alpha channel, so transparent backgrounds stay transparent." },
            { question: "Can I use WebP everywhere on the web?", answer: "All modern browsers have supported WebP for years. The exceptions are some print workflows and older desktop software — keep PNG copies for those." },
            { question: "Are my images uploaded to a server?", answer: "No. Conversion happens in your browser; the files never leave your device." },
          ]}
          related={[
            { href: "/webp-to-png", label: "WebP to PNG", text: "The reverse conversion when a tool demands PNG." },
            { href: "/compress-image-to-100kb", label: "Compress image to 100KB", text: "Hit exact upload limits for forms and portals." },
            { href: "/image-resizer", label: "Image resizer", text: "Match exact pixel dimensions for the web before converting." },
          ]}
        >
          <ImageWorkflows initialMode="convert" headingLevel="h2" initialFormat="image/webp" />
        </ToolLanding>
      </main>
      <Footer />
    </>
  );
}
