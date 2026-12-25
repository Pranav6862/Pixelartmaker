import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "@/styles/globals.css";
// Self-hosted fonts: no runtime requests to font CDNs.
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "@fontsource/silkscreen/400.css";
import "@fontsource/silkscreen/700.css";
import AdScripts from "@/components/ads/AdScripts";
import ConsentBanner from "@/components/ads/ConsentBanner";
import TrayProvider from "@/components/shared/TrayProvider";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (process.env.NODE_ENV === "production" ? "https://pixelartmaker.pages.dev" : undefined);
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : process.env.NODE_ENV === "development" ? new URL("http://localhost:3000") : undefined,
  title: {
    default: "Pixel Art Maker - Image to Pixel Art Converter & 3D Pixel Art",
    template: "%s | Pixel Art Maker",
  },
  description:
    "Convert images to pixel art in your browser, remove backgrounds, spin the result in 3D, and export PNG, SVG or code. No upload, no sign-up - your image stays on your device.",
  applicationName: "Pixel Art Maker",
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
    siteName: "Pixel Art Maker",
    title: "Image to Pixel Art Converter & 3D Pixel Art | Pixel Art Maker",
    description:
      "Convert photos into pixel art in your browser, remove backgrounds, build rotatable 3D, and export PNG, SVG or code. Free, no sign-up.",
    images: [{ url: "/open-graph.png", width: 1440, height: 920, alt: "Pixel Art Maker editor preview" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Image to Pixel Art Converter & 3D Pixel Art | Pixel Art Maker",
    description:
      "Convert photos into pixel art in your browser, remove backgrounds, build rotatable 3D, and export PNG, SVG or code. Free, no sign-up.",
    images: ["/open-graph.png"],
  },
  icons: {
    icon: [
      // Versioned URLs force browsers to fetch the refreshed tab icon instead of reusing a cached favicon.
      { url: `${basePath}/favicon.ico?v=5`, sizes: "48x48" },
      { url: `${basePath}/favicon-v4.png?v=5`, type: "image/png", sizes: "48x48" },
      { url: `${basePath}/icon.svg?v=5`, type: "image/svg+xml" },
      { url: `${basePath}/icons/pwa-192.png?v=5`, type: "image/png", sizes: "192x192" },
    ],
    apple: [{ url: `${basePath}/icons/apple-touch-icon.png?v=5`, sizes: "180x180", type: "image/png" }],
  },
  manifest: `${basePath}/manifest.webmanifest`,
  verification: {
    google: "BKksVBBYr7ZMlvDWkKBeFJ3Z04OtOhlb6hEq7tHnY14",
    other: {
      "msvalidate.01": "6F9DCE5A13473CEF00354C3A3564C51A",
      ...(process.env.NEXT_PUBLIC_ADSENSE_CLIENT
        ? { "google-adsense-account": process.env.NEXT_PUBLIC_ADSENSE_CLIENT }
        : {}),
    },
  },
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
        <Script
          id="theme-preference"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('pixelforge-theme');if(t==='light'||t==='dark'){document.documentElement.dataset.theme=t}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="font-sans">
        <TrayProvider>{children}</TrayProvider>
        <ConsentBanner />
        <AdScripts />
      </body>
    </html>
  );
}
