import type { Metadata } from "next";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ToolLanding from "@/components/marketing/ToolLanding";
import WatermarkStudio from "@/components/tools/WatermarkStudio";

export const metadata: Metadata = {
  title: "Watermark Remover — Remove Watermarks from Photos Online, Free",
  description: "Brush over an unwanted watermark, date stamp or text overlay and remove it from your photo. Free, precise and processed in your browser — your image never uploads.",
  alternates: { canonical: "/watermark-remover" },
  openGraph: {
    title: "Watermark Remover — Remove Watermarks from Photos Online, Free",
    description: "Brush over an unwanted watermark or text overlay and remove it from your photo. Runs in your browser — image never uploads.",
    url: "/watermark-remover",
    type: "website",
  },
};

export default function WatermarkRemoverPage() {
  return (
    <>
      <Navbar />
      <main>
        <ToolLanding
          breadcrumb={[{ name: "Home", url: "/" }, { name: "Watermark image", url: "/image-watermark" }, { name: "Watermark remover", url: "/watermark-remover" }]}
          eyebrow="Image editing tool"
          title="Watermark remover"
          lead="Brush over an unwanted watermark, date stamp or text overlay — the marked area is rebuilt from the pixels around it, right in your browser. Free, precise, and your image never leaves your device."
          trust={["Runs in your browser — images never upload", "Free, no watermark added to results", "Works on photos, screenshots and scans"]}
          steps={[
            { title: "Drop your image", text: "PNG, JPEG or WebP up to 20 MB. The original stays untouched." },
            { title: "Brush over the watermark", text: "Paint across the whole mark with a small margin. Adjust the brush size, unmark mistakes, undo strokes." },
            { title: "Remove and download", text: "Press Remove watermark to fill the marked area from its surroundings, then download as PNG or JPEG." },
          ]}
          introTitle="How watermark removal works here"
          intro={[
            "The tool is an image editor, not a decoder: it does not “unlock” anything hidden. When you brush over a mark and press Remove, the tool rebuilds that region from the surrounding pixels — a content-aware fill like the healing tools in desktop photo editors. Smooth skies, plain walls and simple backgrounds fill back in beautifully; very busy, detailed areas come out softer.",
            "It shines on the jobs people actually have: removing date stamps from old photos, clearing text overlays and captions from screenshots, tidying up your own watermarks before a reprint, or cleaning a stray logo from a picture you took. For a watermark along an edge, cropping is often even cleaner — the image cropper does that instantly.",
            "One note on rights: use it on your own images, or ones you have permission to edit. Removing a watermark from a stock photo or artwork you have not licensed may break the owner's terms — that part is on you, not the tool. Everything runs locally in the browser, so nothing you edit is ever uploaded or stored.",
          ]}
          faqs={[
            { question: "How does the watermark remover work?", answer: "You brush over the watermark and the tool fills the marked area using the pixels around it — a content-aware fill that blends the patch into the background. It is done locally in your browser, and the rest of the image is never touched." },
            { question: "Is it really free and private?", answer: "Yes. No account, no watermark added to your result, and no uploads: the image is processed in your browser and never sent to a server." },
            { question: "What kinds of watermarks remove best?", answer: "Date stamps, text overlays, small logos and stamps over plain or smooth areas — skies, walls, paper. Marks over very busy or textured regions fill in softer, since the tool rebuilds from the surrounding detail. Brush slightly past the mark's edges for the cleanest fill." },
            { question: "Can I remove a watermark from a video or PDF?", answer: "Not yet — this tool handles PNG, JPEG and WebP images. For PDFs you can convert pages to images first with the PDF tools, clean them up here, and rebuild the PDF." },
            { question: "Is it legal to remove a watermark?", answer: "You can freely clean up your own images — your own watermarks, date stamps, captions and screenshots. Removing watermarks from copyrighted photos or stock images you have not licensed may violate the owner's rights and the platform's terms, so only use it on images you have the right to edit." },
            { question: "Do I need to install anything?", answer: "No — it runs in any current browser on desktop or phone, and large images are handled at up to 2048 pixels on the long edge to keep everything fast and responsive." },
          ]}
          related={[
            { href: "/image-watermark", label: "Watermark image", text: "The other direction — stamp your name or copyright line onto a photo." },
            { href: "/image-cropper", label: "Image cropper", text: "Edge watermark? Cropping it out is instant and lossless." },
            { href: "/background-remover", label: "Background remover", text: "Cut out the subject entirely and export a transparent PNG." },
          ]}
        >
          <WatermarkStudio initialView="remove" headingLevel="h2" />
        </ToolLanding>
      </main>
      <Footer />
    </>
  );
}
