import type { Metadata } from "next";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Pixel Art Garden handles images, browser storage and optional advertising on this website.",
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/privacy" } : undefined,
};

export default function PrivacyPage() {
  const updated = "November 28, 2026";
  const adsEnabled = Boolean(process.env.NEXT_PUBLIC_ADSENSE_CLIENT && process.env.NEXT_PUBLIC_ADSENSE_CONSENT_READY === "true");

  return (
    <>
      <Navbar />
      <main className="px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        <article className="prose-pixel mx-auto max-w-3xl">
          <p className="eyebrow">Legal</p>
          <h1>Privacy policy</h1>
          <p className="lead">Last updated {updated}. This page explains how the current Pixel Art Garden website handles information.</p>
          <h2>Images and editor projects</h2>
          <p>The editor processes selected images locally in your browser using the Canvas API. In the current version, Pixel Art Garden does not upload your image to its own image-processing server. Image data is held in the active page while you edit. Exports and downloads are created locally in your browser, and the share button copies only the page address — never your image.</p>
          <h2>Browser storage</h2>
          <p>Pixel Art Garden stores your dark or light theme choice in your browser&apos;s local storage. The editor does not require an account. Clearing browser storage removes this theme preference.</p>
          <h2>Advertising and third-party services</h2>
          {adsEnabled ? (
            <p>This deployment has an advertising client configured. Google and its partners may use cookies or similar technologies to serve, measure or personalize advertising, subject to your settings, applicable law and Google&apos;s policies. Please review Google&apos;s advertising and privacy disclosures. The site shows a consent prompt before any advertising or analytics script is loaded, and your choice is stored in your browser. The site operator keeps this policy aligned with the actual ad and consent setup.</p>
          ) : (
            <p>Advertising is not configured in this build. If the site operator later enables Google AdSense, Google and its partners may use cookies or similar technologies to serve or measure ads. The operator must update this policy, publish accurate advertising disclosures and configure any consent mechanism required for the regions and ad settings served.</p>
          )}
          <h2>Analytics and logs</h2>
          <p>With your consent, the site may load Google Analytics to measure visits and product events such as an image being uploaded or an export completing. These events contain no image data and no personal data. A cookieless web-analytics beacon may also measure page visits without storing identifiers. The hosting provider processes standard technical request logs to operate and secure the website. You can decline advertising and analytics cookies in the consent prompt and still use every feature of the editor.</p>
          <h2>Your choices</h2>
          <p>You can use the editor without uploading the source image to Pixel Art Garden. You can decline to load the site, clear local storage, or use browser controls to manage cookies and local data. Browser and third-party settings may affect how ads are shown.</p>
          <h2>Contact</h2>
          <p>For privacy questions, use the contact details on the <a href="/contact">Contact page</a>. The website operator should provide a monitored email address before public launch.</p>
          <p className="legal-note">This is a practical starter policy, not legal advice. The site owner should review it against the actual hosting, analytics, advertising, consent and business setup before publishing.</p>
        </article>
      </main>
      <Footer />
    </>
  );
}
