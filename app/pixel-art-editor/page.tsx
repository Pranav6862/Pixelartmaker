import type { Metadata } from "next";
import PixelForgeEditor from "@/components/editor/PixelForgeEditor";

export const metadata: Metadata = {
  title: "Pixel Art Editor",
  description: "Convert a photo into pixel art with live palette, pixel-size and dithering controls. Your image is processed in your browser.",
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/pixel-art-editor" } : undefined,
  robots: { index: false, follow: true },
};

export default function PixelArtEditorPage() {
  return <PixelForgeEditor />;
}
