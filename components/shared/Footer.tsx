import Link from "next/link";
import { LayoutGrid } from "lucide-react";

const groups = [
  {
    heading: "Pixel tools",
    links: [
      { href: "/pixel-art-editor", label: "Editor" },
      { href: "/3d-pixel-art", label: "3D Pixel Art" },
      { href: "/guides", label: "Guides" },
    ],
  },
  {
    heading: "Image tools",
    links: [
      { href: "/image-compressor", label: "Image Compressor" },
      { href: "/image-resizer", label: "Image Resizer" },
      { href: "/photo-signature-resizer", label: "Photo & Signature Resizer" },
      { href: "/image-converter", label: "Image Converter" },
      { href: "/image-cropper", label: "Image Cropper" },
      { href: "/image-watermark", label: "Watermark Image" },
      { href: "/watermark-remover", label: "Watermark Remover" },
      { href: "/favicon-maker", label: "Favicon Maker" },
      { href: "/background-remover", label: "Background Remover" },
    ],
  },
  {
    heading: "Convert & generate",
    links: [
      { href: "/heic-to-jpg", label: "HEIC to JPG" },
      { href: "/avif-to-jpg", label: "AVIF to JPG" },
      { href: "/webp-to-png", label: "WebP to PNG" },
      { href: "/jpg-to-png", label: "JPG to PNG" },
      { href: "/png-to-jpg", label: "PNG to JPG" },
      { href: "/png-to-webp", label: "PNG to WebP" },
      { href: "/qr-code-generator", label: "QR Code Generator" },
      { href: "/video-compressor", label: "Video Compressor (Beta)" },
      { href: "/pdf-compressor", label: "PDF tools" },
    ],
  },
  {
    heading: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="relative border-t border-white/10 bg-charcoal-900/60 px-4 py-12 backdrop-blur-sm sm:px-6">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1.2fr_2fr]">
        <div className="space-y-3">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-accent-cyan to-accent-emerald text-charcoal-900 shadow-[0_4px_12px_rgba(56,199,213,0.22)]">
              <LayoutGrid size={16} strokeWidth={2.4} aria-hidden="true" />
            </span>
            <span className="text-base font-bold tracking-tight text-accent-ivory">Pixel Art Maker</span>
          </Link>
          <p className="max-w-xs text-xs leading-5 text-muted-foreground">
            A privacy-first, browser-based toolkit for turning images into crisp pixel art, compressing files, and more. Everything runs locally on your device.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="grid grid-cols-2 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {groups.map((group) => (
            <div key={group.heading}>
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-ivory">{group.heading}</p>
              <ul className="space-y-2 text-xs text-muted-foreground">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="inline-block py-0.5 transition hover:text-accent-cyan">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="mx-auto mt-10 flex max-w-7xl flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-6 text-[11px] text-muted-foreground">
        <p>© {new Date().getFullYear()} Pixel Art Maker. Built for playful pixels.</p>
        <p>No uploads · No sign-up required</p>
      </div>
    </footer>
  );
}
