import type { Metadata } from "next";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Terms for using the Pixel Art Maker browser-based pixel art editor.",
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/terms" } : undefined,
};

export default function TermsPage() {
  return (
    <>
      <Navbar />
      <main className="px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        <article className="prose-pixel mx-auto max-w-3xl">
          <p className="eyebrow">Legal</p>
          <h1>Terms of use</h1>
          <p className="lead">Last updated May 26, 2026. These plain-language terms cover the current Pixel Art Maker website and browser editor.</p>
          <h2>Using the tool</h2>
          <p>You may use Pixel Art Maker to experiment with images that you own or are authorized to use. You are responsible for your source material and for ensuring that your use of any exported result follows applicable law and third-party rights.</p>
          <h2>Local processing and files</h2>
          <p>Image processing takes place in your browser in the current version. Exported images and project files are created on your device. Keep your own backups of anything you want to retain; Pixel Art Maker does not currently provide cloud storage or account-based recovery.</p>
          <h2>Advertising and third-party services</h2>
          <p>The site may display advertising provided by Google or other third parties. Ad content, targeting, availability, and measurement are controlled in part by those providers and may depend on your region, browser settings, and their review or account configuration. Visiting the site does not guarantee that ads will appear. Third-party services are subject to their own terms and privacy practices; see the <a href="/privacy">Privacy Policy</a> for more information.</p>
          <h2>Availability and results</h2>
          <p>The site is provided as-is and may change, be interrupted or become unavailable. Pixel Art Maker does not guarantee that a particular setting, export or result will meet a specific production requirement. Check file dimensions, transparency and visual quality in your target application before relying on an export.</p>
          <h2>Acceptable use</h2>
          <p>Do not use the website to violate another person&apos;s rights, disrupt the service, attempt unauthorized access, or upload content that you are not permitted to use. Nothing in these terms gives Pixel Art Maker ownership of your source images or grants rights to third-party material contained in them.</p>
          <h2>Changes and contact</h2>
          <p>These terms may be updated as the service changes. Continued use after an update means you accept the revised terms to the extent allowed by applicable law. Contact details should be provided on the <a href="/contact">Contact page</a>.</p>
          <p className="legal-note">This starter document is not legal advice. The site owner should have it reviewed for the jurisdiction and business model in which the website is published.</p>
        </article>
      </main>
      <Footer />
    </>
  );
}
