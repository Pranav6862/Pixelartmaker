import type { Metadata, Viewport } from "next";
import "@/styles/globals.css";
// Self-hosted fonts: no runtime requests to font CDNs.
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "@fontsource/silkscreen/400.css";
import "@fontsource/silkscreen/700.css";
import AdScripts from "@/components/ads/AdScripts";
import ConsentBanner from "@/components/ads/ConsentBanner";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  title: {
    default: "Pixel Art Garden — Free Online Pixel Art Maker & Image Converter",
    template: "%s | Pixel Art Garden",
  },
  description:
    "Turn photos into pixel art in your browser. Adjust pixel size, palettes and dithering, compare results, then export PNG, SVG or code. Your image stays on your device.",
  applicationName: "Pixel Art Garden",
  keywords: [
    "pixel art converter",
    "photo to pixel art",
    "image to pixel art",
    "convert photo to pixel art",
    "pixelate image online",
    "free pixel art maker",
    "pixel art PNG export",
  ],
  openGraph: {
    type: "website",
    siteName: "Pixel Art Garden",
    title: "Free Online Pixel Art Maker & Image Converter | Pixel Art Garden",
    description:
      "Create and export pixel art from a photo with a free, privacy-first browser tool.",
    images: [{ url: "/opengraph-image.png", width: 1440, height: 920, alt: "Pixel Art Garden editor preview" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Online Pixel Art Maker & Image Converter | Pixel Art Garden",
    description:
      "Create and export pixel art from a photo with a free, privacy-first browser tool.",
    images: ["/opengraph-image.png"],
  },
  icons: { icon: `${basePath}/icon.svg` },
  manifest: `${basePath}/manifest.webmanifest`,
  // Preview builds are intentionally noindex until a real public domain is configured.
  robots: siteUrl ? { index: true, follow: true } : { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0b0f0e" },
    { media: "(prefers-color-scheme: light)", color: "#f3f5f1" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="dark" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('pixelforge-theme');if(t==='light'||t==='dark'){document.documentElement.dataset.theme=t}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="font-sans">
        {children}
        <AdScripts />
        <ConsentBanner />
      </body>
    </html>
  );
}
