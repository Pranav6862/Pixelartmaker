import type { Metadata } from "next";
import Link from "next/link";

// A static export has no server to redirect from, so the old `redirect()` call
// here produced an error page. This route now sends visitors on to the PDF
// compressor and keeps itself out of the index.
export const metadata: Metadata = {
  title: "PDF tools",
  robots: { index: false, follow: true },
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/pdf-compressor" } : undefined,
};

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

export default function PdfToolsPage() {
  return (
    <>
      <meta httpEquiv="refresh" content={`0; url=${basePath}/pdf-compressor`} />
      <main className="flex min-h-[60vh] items-center justify-center px-6 py-24">
        <p className="text-center text-sm leading-6 text-muted-foreground">
          PDF tools now live in the PDF compressor.{" "}
          <Link href="/pdf-compressor" className="font-medium text-accent-cyan hover:underline">
            Open the PDF compressor
          </Link>
          .
        </p>
      </main>
    </>
  );
}
