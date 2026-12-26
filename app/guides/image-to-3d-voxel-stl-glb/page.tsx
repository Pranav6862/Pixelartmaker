import type { Metadata } from "next";
import { asciiMeta } from "@/lib/seo";
import SeoGuidePage from "@/components/marketing/SeoGuidePage";

const path = "/guides/image-to-3d-voxel-stl-glb";
const description = "Convert an image into a rotatable voxel-style 3D model in your browser, then export GLB, OBJ, or STL for compatible 3D tools and workflows.";

export const metadata: Metadata = {
  title: "Image to 3D Voxel Model: Export STL or GLB",
  description: asciiMeta(description),
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: path } : undefined,
};

export default function ImageTo3DVoxelGuide() {
  return (
    <SeoGuidePage
      path={path}
      title="Convert an image to a 3D voxel model: STL and GLB exports"
      eyebrow="3D workflow guide"
      description={description}
      lead="Turn a photo or illustration into pixel art, then rebuild the result as rotatable 3D pixel blocks. Pixel Art Maker creates the preview and model in your browser and offers GLB, OBJ, and STL downloads."
      sections={[
        {
          heading: "From image to voxel-style model",
          body: <p>Start with an image that has a clear subject. Adjust pixel size, palette, and dithering until the 2D result reads well; the 3D view uses that styled pixel result to build a block-based form. Use the pixel-block mode for visible cube-like geometry, or choose smooth solid for a continuous surface.</p>,
          bullets: [<><strong>GLB:</strong> convenient for previews and imports into compatible 3D tools.</>, <><strong>OBJ:</strong> a widely supported mesh format for 3D software.</>, <><strong>STL:</strong> a geometry-focused format commonly used in 3D-printing workflows.</>],
        },
        {
          heading: "A practical export workflow",
          body: <p>Upload an image in the editor, tune the pixel grid and color treatment, open the 3D view, rotate the model to inspect its silhouette, then choose the export format that fits your next tool. For 3D printing, inspect and slice the STL in your slicer before printing. For GLB or OBJ, check the result in the target application before building it into a project.</p>,
        },
        {
          heading: "Know what the export does",
          body: <p>This is an automatic image-to-3D conversion workflow, not a hand-placed voxel sculptor or a full CAD modeller. Very large pixel grids may be simplified to keep the browser preview responsive. Geometry, materials, and color support vary between formats and downstream applications, so verify the imported model before production use.</p>,
        },
      ]}
      faqs={[
        { question: "Can I convert a photo to an STL file?", answer: "Yes. Convert the image, open the 3D view, and export the resulting model as STL. Review the mesh in a slicer before printing; the export is not a guarantee that a model is print-ready for every printer or project." },
        { question: "Should I choose STL or GLB?", answer: "Choose STL for a geometry handoff to a 3D-printing slicer. Choose GLB when you want a convenient 3D asset for compatible viewers, design tools, or game workflows. Check material and color support in your destination app." },
        { question: "Does the image upload to a server?", answer: "The built-in conversion and 3D generation run in your browser. The selected image is not intentionally uploaded to a Pixel Art Maker image-processing service." },
      ]}
      related={[
        { href: "/3d-pixel-art", label: "3D pixel art maker and export overview" },
        { href: "/guides/pixel-art-export-sizes", label: "Pixel art export sizes and formats" },
        { href: "/guides/photo-to-minecraft-pixel-art-obj", label: "Photo to Minecraft-style pixel art and OBJ" },
        { href: "/guides/image-to-css-pixel-art-generator", label: "Image to CSS pixel art generator" },
      ]}
    />
  );
}
