import type { Metadata, Viewport } from "next";
import "@/styles/globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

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
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
