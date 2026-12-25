import type { Metadata } from "next";
import PixelForgeEditor from "@/components/editor/PixelForgeEditor";
import ToolSchema from "@/components/shared/ToolSchema";

export const metadata: Metadata = {
  title: "Pixel Art Editor",
  description: "Convert a photo into pixel art with live palette, pixel-size and dithering controls. Your image is processed in your browser.",
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: "/pixel-art-editor" } : undefined,
};

export default function PixelArtEditorPage() {
  return (
    <>
      <h1 className="sr-only">Pixel art editor</h1>
      <PixelForgeEditor />
      <ToolSchema name="Pixel Art Editor and 3D Pixel Art" path="/pixel-art-editor" description="Turn images into pixel art in the browser, with a rotatable 3D preview and PNG, SVG, GLB, OBJ or STL downloads." />
    </>
  );
}
