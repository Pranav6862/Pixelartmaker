import type { Metadata, Viewport } from "next";
import "@/styles/globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  title: {
    default: "PixelForge — Free Online Pixel Art Converter",
    template: "%s | PixelForge",
  },
  description:
    "Turn photos into pixel art in your browser. Adjust pixel size, palettes and dithering, compare results, then export PNG, SVG or code. Your image stays on your device.",
  applicationName: "PixelForge",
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
    siteName: "PixelForge",
    title: "PixelForge — Free Online Pixel Art Converter",
    description:
      "Create and export pixel art from a photo with a free, privacy-first browser tool.",
    images: [{ url: "/opengraph-image.png", width: 1440, height: 920, alt: "PixelForge editor preview" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "PixelForge — Free Online Pixel Art Converter",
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
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@100..900&family=Space+Grotesk:wght@400..700&family=Silkscreen:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans">{children}</body>
    </html>
  );
}
