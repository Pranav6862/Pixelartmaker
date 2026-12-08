import type { Metadata } from "next";
import Navbar from "@/components/shared/Navbar";
import Footer from "@/components/shared/Footer";
import ConsentPreferences from "@/components/ads/ConsentPreferences";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Pixel Art Maker and third-party providers may process information when you use this website.",
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/privacy" } : undefined,
};

export default function PrivacyPage() {
  return (
    <>
      <Navbar />
      <main className="px-4 pb-20 pt-28 sm:px-6 sm:pt-36">
        <article className="prose-pixel mx-auto max-w-3xl">
          <p className="eyebrow">Legal</p>
          <h1>Privacy policy</h1>
          <p className="lead">Last updated November 28, 2026. This policy describes the information that may be processed when you use Pixel Art Maker. Third-party providers control some of their own processing, and we may not receive or know every detail of it.</p>

          <h2>How images and privacy work</h2>
          <p>The editor processes selected image pixels in your browser with the Canvas API and does not intentionally upload them to a Pixel Art Maker image-processing service. There is no account registration or cloud image library in the current editor. This describes the editor’s intended workflow; browser extensions, device-level services, and third-party scripts operate separately.</p>
          <p>This does not mean that no information is processed. The hosting provider and Google advertising services, and analytics services when configured, may receive technical, browser, page-use, or ad-interaction information. We do not intentionally provide your canvas image to Google for ad targeting. Providers may process information under their own policies, and we may not see every detail. Avoid using the site with sensitive images if you are not comfortable with browser-based processing or third-party services on the page.</p>

          <h2>Advertising and Google</h2>
          <p>This site loads Google AdSense, including Auto ads. Google and its partners may collect or receive information such as IP address, cookie or device identifiers, browser and device characteristics, approximate location, page URL or referrer, ad views, and interactions. They may use this information to provide, limit, measure, protect, or personalize advertising, subject to your settings, Google’s policies, and applicable law. Google determines some processing purposes and retention practices independently; Pixel Art Maker may not receive a full record of the data Google processes.</p>
          <p>For details about Google’s processing and available controls, review <a href="https://policies.google.com/technologies/partner-sites">How Google uses information from sites or apps that use its services</a> and your <a href="https://myadcenter.google.com/">Google Ads settings</a>. Ad availability and personalization depend on Google’s review, account configuration, region, browser choices, and other factors.</p>

          <h2>Advertising preferences and regional consent</h2>
          <p>This site does not show a homemade, sitewide advertising-consent prompt. Google’s certified Privacy &amp; messaging CMP can present consent messages to visitors in applicable regions when it has been configured and published in the site owner’s AdSense account. Account configuration is separate from this website code; we cannot represent that regional CMP messages are active until the production AdSense setup has been verified. Where available, use the control below to review or revoke consent through Google’s CMP.</p>
          <p>Google requires publishers serving personalized ads to users in the European Economic Area, the United Kingdom, and Switzerland to use a Google-certified CMP integrated with the IAB Europe Transparency and Consent Framework. Applicable obligations can vary by location and processing. See <a href="https://support.google.com/adsense/answer/13554116">Google’s publisher consent requirements</a> and <a href="https://support.google.com/adsense/answer/16918505">Privacy &amp; messaging information</a>.</p>
          <div className="not-prose my-5"><ConsentPreferences /></div>

          <h2>Cookies and local storage</h2>
          <p>Pixel Art Maker uses browser local storage for the theme preference. Google or other providers may set or read cookies, local storage, or similar technologies when their scripts run. Browser controls can help manage or clear stored data, but blocking technologies may affect advertising or site features.</p>

          <h2>Hosting, analytics, and security</h2>
          <p>The hosting and delivery provider may process technical request information such as IP address, requested URL, timestamps, user-agent, referrer, and security events in order to deliver, troubleshoot, and protect the site. If configured, Google Analytics or Cloudflare web analytics may also process visit or event information under their own terms and settings. We cannot guarantee that providers do not collect information beyond what is visible to us; consult their privacy documentation for current practices and retention details.</p>

          <h2>Retention and sharing</h2>
          <p>Theme and preference values remain in this browser until changed or cleared. Pixel Art Maker does not operate an account system or image-processing upload service in the current editor. Third-party providers set their own retention periods for information they process. We do not sell information from an account database; this statement does not describe or limit the independent practices of providers whose code or infrastructure may be used on the site.</p>

          <h2>Children’s privacy</h2>
          <p>Pixel Art Maker is a general-purpose creative tool and is not specifically designed for children. The site has no accounts, age gate, or child-profile system, and the editor processes selected images locally rather than uploading them to a Pixel Art Maker image-processing service. This describes the site’s own editor and does not cover information independently processed by hosting or advertising providers, as described above. Adults should supervise children’s use and avoid entering personal information. A parent or guardian with a concern can use the <a href="/contact">Contact page</a> to reach the site operator.</p>

          <h2>Your choices and contact</h2>
          <p>You can review or revoke consent through Google’s consent control where the CMP is available, adjust Google ad settings, manage cookies in your browser, or stop using the site. Your options and rights depend on your location and the provider involved. For questions about this site’s practices, use the <a href="/contact">Contact page</a>.</p>
          <p className="legal-note">This policy is a plain-language summary, not legal advice or a guarantee of compliance. The site operator should verify the actual production configuration, identify the responsible operator and contact details, and obtain legal review for the jurisdictions served. Update this page when providers or settings change.</p>
        </article>
      </main>
      <Footer />
    </>
  );
}
