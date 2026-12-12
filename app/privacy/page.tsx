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
          <p>The image compressor, resizer, converter, cropper, favicon maker, and PDF tools also process selected files in the browser; they do not send file contents to a Pixel Art Maker processing server or make them available to other users. Files and generated previews/results are held temporarily in the active page while you work, not written by these tools to Pixel Art Maker accounts, local storage, or an image/PDF library. Use each tool’s <strong>Clear files</strong> or <strong>Clear image</strong> control to remove its current queue and revoke preview links. Switching between tool tabs keeps each queue available for your session; navigating away or closing the tab releases the page’s working references, subject to normal browser memory management.</p>
          <p>If you choose to download a result, your browser saves that copy to your device; Pixel Art Maker cannot remove files from your Downloads folder. Browser history, operating-system file-picker history, backups, extensions, or security software are outside the site’s control.</p>
          <p>This does not mean that no information is processed. The hosting provider and Google advertising services, and analytics services when configured, may receive technical, browser, page-use, or ad-interaction information. We do not intentionally provide your canvas image to Google for ad targeting. Providers may process information under their own policies, and we may not see every detail. Avoid using the site with sensitive images if you are not comfortable with browser-based processing or third-party services on the page.</p>

          <h2>Advertising and Google</h2>
          <p>Advertising is disabled unless the site operator configures the master ad switch, a publisher ID, an approved slot, and the consent-readiness setting. If enabled, the Google AdSense script and ad placements are withheld until you grant the site’s stored advertising preference. A reserved banner may appear below the image/PDF workspace, never over the tools or their action buttons. The ad script may load on these pages after consent, but image files are processed locally and are not intentionally sent to Google for ad targeting. Google and its partners may then process browser, device, page, and ad-interaction information and may use cookies or similar technologies for ad delivery and measurement. The site does not claim that its first-party preference control is a certified Consent Management Platform or that it satisfies legal requirements in every region. The operator must configure an appropriate consent platform before enabling ads where required.</p>
          <p>For details about Google’s processing and available controls, review <a href="https://policies.google.com/technologies/partner-sites">How Google uses information from sites or apps that use its services</a> and your <a href="https://myadcenter.google.com/">Google Ads Settings</a>, or opt out of third-party personalized advertising cookies via <a href="https://www.aboutads.info/">aboutads.info</a>. Ad availability and personalization depend on Google’s review, account configuration, region, browser choices, and other factors.</p>

          <h2>Advertising preferences and regional consent</h2>
          <p>Visitors in any region can manage or opt out of personalized advertising through <a href="https://myadcenter.google.com/">Google Ads Settings</a>, <a href="https://www.aboutads.info/">aboutads.info</a>, or their browser’s cookie controls.</p>
          <p>The current code provides a first-party allow/decline preference only; it does not include or claim a Google-certified CMP or IAB TCF integration. Advertising remains disabled unless the operator has explicitly marked the required consent configuration as ready. This control alone is not a determination of legal compliance. Review or change the stored preference using the control below. See <a href="https://support.google.com/adsense/answer/16918505">Google Privacy &amp; messaging information</a>.</p>
          <div className="not-prose my-5"><ConsentPreferences /></div>

          <h2>Aggregate tool-use counter</h2>
          <p>When the optional aggregate counter is configured, a successful tool operation sends only a fixed tool identifier to a Cloudflare Worker, which increments an aggregate total in D1. It does not send image or PDF contents, file names, generated outputs, or visitor identifiers. The public totals are refreshed in this repository README once daily by GitHub Actions. The counter is disabled when its endpoint is not configured.</p>

          <h2>Cookies and local storage</h2>
          <p>Pixel Art Maker uses browser local storage for the theme preference. Google or other providers may set or read cookies, local storage, or similar technologies when their scripts run. Browser controls can help manage or clear stored data, but blocking technologies may affect advertising or site features.</p>

          <h2>Hosting, analytics, and security</h2>
          <p>This website is hosted on Cloudflare Pages. To deliver pages and protect the service, Cloudflare may process standard connection and request information such as IP address, browser type, requested page, and security events. Image conversion, background removal, and 3D processing run in your browser; selected image files are not intentionally uploaded to Pixel Art Maker servers.</p>
          <p>Pixel Art Maker does not send image files, image pixels, or individual editor-setting changes to analytics. If Google Analytics is configured, the site may send basic feature-use events such as image upload, conversion completion, opening the 3D view, and export format. Google AdSense may use cookies or technical identifiers for ad delivery, measurement, and invalid-activity protection, as described above. Cloudflare web analytics may also process visit metrics when enabled. Providers may process information under their own policies.</p>

          <h2>Feedback and contact form</h2>
          <p>If you use our feedback and privacy contact form, hosted by Tally, we receive the category you choose, your message, and any optional reply email you provide. Tally processes and stores submitted responses for the site operator, who can access them in the Tally account. Please do not submit private images or sensitive personal information. See <a href="https://tally.so/help/privacy-policy">Tally’s privacy notice</a> for information about its own processing.</p>

          <h2>Retention and sharing</h2>
          <p>Theme and preference values remain in this browser until changed or cleared. Pixel Art Maker does not operate an account system or image-processing upload service in the current editor. Third-party providers set their own retention periods for information they process. We do not sell information from an account database; this statement does not describe or limit the independent practices of providers whose code or infrastructure may be used on the site.</p>

          <h2>Children’s privacy</h2>
          <p>This website is a general-audience creative tool and is not directed to children under 13 (or the applicable age of digital consent in your jurisdiction). The site has no user accounts, child profiles, or cloud image library. Selected images are processed locally in the browser and are not intentionally uploaded to a Pixel Art Maker image-processing service; we do not maintain uploaded-image records. This does not mean that no information about visitors is processed: third-party services such as Google AdSense may process technical identifiers or use cookies to display advertisements, as described above. If you are a parent or guardian with a privacy concern, contact us through the <a href="/contact">Contact page</a>. You can also review <a href="https://policies.google.com/privacy">Google’s Privacy Policy</a> and <a href="https://myadcenter.google.com/">Google Ads Settings</a> for information and controls related to Google services.</p>

          <h2>Your choices and contact</h2>
          <p>You can change the site’s stored advertising/analytics preference using the consent control above, adjust your <a href="https://myadcenter.google.com/">Google Ads Settings</a>, manage cookies in your browser, or stop using the site. Changing the site preference controls future script loading; a third-party script already loaded during the current page view cannot be recalled. Your options and rights depend on your location and the provider involved. For questions about this site’s privacy practices, please reach out via our <a href="/contact">Contact page</a>.</p>
        </article>
      </main>
      <Footer />
    </>
  );
}
