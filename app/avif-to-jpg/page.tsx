import type { Metadata } from "next";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ToolLanding from "@/components/marketing/ToolLanding";
import ImageWorkflows from "@/components/tools/ImageWorkflows";

export const metadata: Metadata = {
  title: "AVIF to JPG - Convert AVIF Images Online, Free & Private",
  description: "Turn AVIF files into JPGs that every device, form and printer accepts. Free, batch-friendly and processed in your browser - your images never upload.",
  alternates: { canonical: "/avif-to-jpg" },
  openGraph: {
    title: "AVIF to JPG - Convert AVIF Images Online, Free & Private",
    description: "Turn AVIF files into JPGs every device and form accepts. Processed in your browser - images never upload.",
    url: "/avif-to-jpg",
    type: "website",
  },
};

export default function AvifToJpgPage() {
  return (
    <>
      <Navbar />
      <main>
        <ToolLanding
          breadcrumb={[{ name: "Home", url: "/" }, { name: "Image converter", url: "/image-converter" }, { name: "AVIF to JPG", url: "/avif-to-jpg" }]}
          eyebrow="Image converter preset"
          title="AVIF to JPG"
          lead="AVIF is the web's newest image format — excellent compression, patchy support. When a form, editor, print kiosk or older device refuses the file, the converter below is preset to JPG: drop your AVIFs and download."
          trust={["Runs in your browser — images never upload", "Batch conversion supported", "Free, no watermarks"]}
          steps={[
            { title: "Drop your AVIF files", text: "Usually saved from a modern browser or a stock-photo site." },
            { title: "Output is preset to JPG", text: "JPG is selected already — quality 90+ keeps the result visually identical to the AVIF." },
            { title: "Download the JPGs", text: "Each file converts with its own download button and size estimate." },
          ]}
          introTitle="What AVIF is — and why it sometimes needs converting"
          intro={[
            "AVIF (AV1 Image File Format) compresses images better than any format before it, which is why modern browsers and image sites adopted it quickly. The catch is everything around the browser: older phones and Safari versions, Windows photo viewers, office software, print kiosks and many upload forms still don't accept AVIF — or open it as a blank file.",
            "Converting to JPG solves that in one step. JPG is the most compatible image format in existence, and at quality 90 or above the converted copy is visually identical to the AVIF. Your browser decodes the AVIF locally and re-encodes it as JPG — the file never uploads anywhere.",
            "One honest note: conversion happens inside your browser, so it needs a browser new enough to open AVIF in the first place (current Chrome, Edge, Firefox and Safari all do). If the tool reports it can't read the file, update the browser and try again.",
          ]}
          table={{
            title: "What changes when AVIF becomes JPG",
            caption: "AVIF packs more detail per kilobyte; JPG opens everywhere.",
            head: [
              "Property",
              "AVIF (your input)",
              "JPG (the output)",
            ],
            rows: [
              ["Transparency", "Supported", "Flattened onto white"],
              ["File size", "Reference", "Typically 2-4x larger"],
              ["Detail at the same size", "Very efficient, especially in gradients", "Slightly softer, mostly in smooth areas"],
              ["Compatibility", "Recent browsers only", "Universal"],
              ["Best use", "Modern web images", "Forms, printers, older software"],
            ],
            note: "AVIF can only be decoded by a browser that supports it. If a photo will not preview here, update the browser or re-export the AVIF from the app that produced it.",
          }}
          faqs={[
            { question: "What is an AVIF file?", answer: "AVIF is a modern image format based on the AV1 video codec. It produces much smaller files than JPG or PNG at the same quality, and modern browsers use it for web images — but many older tools and forms still can't open it." },
            { question: "How do I convert AVIF to JPG for free?", answer: "Drop AVIF files into the converter above with JPG output preset and download the results. It is free, unlimited and runs entirely in your browser." },
            { question: "Why won't my AVIF file open?", answer: "AVIF is recent: older operating systems, photo viewers and software predate it. Converting to JPG is the quickest fix — JPG opens literally everywhere." },
            { question: "Will I lose quality?", answer: "Very little. At quality 90 or above the JPG is visually identical to the AVIF; the format changes from modern to universal." },
            { question: "Do my images get uploaded to a server?", answer: "No — your browser decodes and re-encodes the files locally. Nothing is uploaded, stored or shared." },
            { question: "Can I convert several AVIF files at once?", answer: "Yes, drop a batch and convert all of them together, each with its own download button and size readout." },
          ]}
          related={[
            { href: "/heic-to-jpg", label: "HEIC to JPG", text: "iPhone photos arriving as HEIC? Same one-step fix." },
            { href: "/png-to-jpg", label: "PNG to JPG", text: "Convert heavy PNGs into universally accepted JPGs." },
            { href: "/compress-image-to-100kb", label: "Compress image to 100KB", text: "Fit the converted JPG into a form's upload limit." },
          ]}
        >
          <ImageWorkflows initialMode="convert" headingLevel="h2" initialFormat="image/jpeg" />
        </ToolLanding>
      </main>
      <Footer />
    </>
  );
}
