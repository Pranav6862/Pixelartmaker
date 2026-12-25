import type { Metadata } from "next";
import { asciiMeta } from "@/lib/seo";
import ToolSchema from "@/components/shared/ToolSchema";
import Link from "next/link";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ImageToolSwitcher from "@/components/tools/ImageToolSwitcher";

const description = "Optimize PDF files for free in your browser. This local, lossless structural optimization keeps original bytes when optimization would increase file size.";

export const metadata: Metadata = {
  title: "PDF Compressor - Optimize PDF Files in Your Browser",
  description: asciiMeta(description),
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/pdf-compressor" } : undefined,
};

export default function PdfCompressorPage() {
  return <>
    <Navbar />
    <main className="pf-tool-page">
      <ImageToolSwitcher initialCategory="pdf" initialPdfOperation="compress" />
      <section className="border-t border-border bg-charcoal-900/40 px-4 py-12 sm:px-6">
        <div className="prose-pixel mx-auto max-w-3xl">
          <h2>Compress a PDF without uploading it</h2>
          <p>This PDF optimizer runs in your browser using a local worker. It performs a lossless structural optimization: it does not resample pages or deliberately reduce image resolution. If the optimized file would be larger, the original bytes are kept instead.</p>

          <h2>How to optimize a PDF</h2>
          <ol>
            <li>Choose <strong>Compress PDFs</strong> in the PDF task menu. This page opens with that task selected.</li>
            <li>Add one or more PDF files up to 30 MB each, then start the optimization.</li>
            <li>Review the measured output size and download each optimized file. If a file has no size reduction, the original is retained.</li>
          </ol>

          <h2>What to expect from PDF compression</h2>
          <p>Lossless structural optimization can remove or rewrite redundant document data, but it cannot guarantee a smaller file. Photo-heavy or already-optimized PDFs may see little or no reduction because this tool does not recompress their page images. That trade-off helps preserve the original page appearance and image quality.</p>
          <p>Password-protected, damaged, or unsupported PDFs are reported as errors rather than silently skipped. Files are processed in this browser; they are not sent to a remote compression service.</p>

          <h2>PDF tools in the same workspace</h2>
          <p>Use the task menu to make a PDF from supported images, merge PDF files, extract selected pages, or render PDF pages as JPEG or PNG images. For image file compression, resizing, conversion, cropping, and favicon generation, open the <Link href="/image-compressor">image tools workspace</Link>.</p>

          <h2>PDF compression questions</h2>
          <details className="my-3 rounded-xl border border-border bg-charcoal-800/30 p-4">
            <summary className="cursor-pointer font-semibold text-accent-ivory">Will this reduce every PDF’s file size?</summary>
            <p>No. The optimizer keeps the original bytes if the optimized result would be larger. Photo-heavy files may not shrink because their page images are not resampled.</p>
          </details>
          <details className="my-3 rounded-xl border border-border bg-charcoal-800/30 p-4">
            <summary className="cursor-pointer font-semibold text-accent-ivory">Does compression lower image quality?</summary>
            <p>This tool performs lossless structural optimization and does not resample pages. It is designed to preserve their content; the actual output size is shown after processing.</p>
          </details>
          <details className="my-3 rounded-xl border border-border bg-charcoal-800/30 p-4">
            <summary className="cursor-pointer font-semibold text-accent-ivory">Are my PDFs uploaded?</summary>
            <p>No. PDF compression runs locally in your browser using a Web Worker. Your PDF files are not uploaded to a server.</p>
          </details>
        </div>
      </section>
    </main>
    <Footer />
      <ToolSchema name="PDF Compressor" path="/pdf-compressor" description={asciiMeta(description)} />
  </>;
}
