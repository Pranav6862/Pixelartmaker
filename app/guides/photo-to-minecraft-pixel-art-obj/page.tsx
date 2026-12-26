import type { Metadata } from "next";
import { asciiMeta } from "@/lib/seo";
import SeoGuidePage from "@/components/marketing/SeoGuidePage";

const path = "/guides/photo-to-minecraft-pixel-art-obj";
const description = "Make a Minecraft-inspired pixel-art reference from a photo, explore it as a rotatable 3D block-style model, and export an OBJ mesh in your browser.";

export const metadata: Metadata = {
  title: "Photo to Minecraft Pixel Art OBJ: Browser Guide",
  description: asciiMeta(description),
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: path } : undefined,
};

export default function MinecraftPixelArtObjGuide() {
  return (
    <SeoGuidePage
      path={path}
      title="Photo to Minecraft-style pixel art and OBJ"
      eyebrow="Game-art workflow guide"
      description={description}
      lead="Turn a photo into a blocky pixel-art reference, then preview a 3D pixel-block model and export an OBJ mesh. This workflow helps prepare visual references for a Minecraft-inspired build; it does not create a Minecraft world, schematic, or automatic in-game structure."
      sections={[
        {
          heading: "Prepare a readable block-art reference",
          body: <p>Choose a photo with a clear silhouette and simple background. In the editor, adjust pixel size to control the block scale, choose a palette that separates the subject from its background, and compare the result with the source before exporting. Chunkier grids can be easier to translate into a block-by-block reference, while finer grids preserve more detail.</p>,
        },
        {
          heading: "Preview the image as 3D blocks",
          body: <p>After styling the image, open the 3D view and select pixel blocks to inspect the converted result as a rotatable voxel-style form. Export OBJ when you need a mesh file for a compatible 3D application or as a visual reference alongside your build process. Import behavior and material support depend on the destination software.</p>,
          bullets: ["The OBJ is a 3D mesh export, not a Minecraft schematic or structure file.", "The editor does not place blocks in a Minecraft world or generate coordinates for a build.", "Use the 2D PNG as a simple reference, or inspect the OBJ in a compatible 3D tool."],
        },
        {
          heading: "Use the output as a guide, not an automatic build",
          body: <p>Pixel Art Maker simplifies an image into a grid and can turn that result into a 3D form. It does not map colors to Minecraft block inventory, produce a Litematica or WorldEdit file, or guarantee that a model can be imported directly into Minecraft. Treat the result as concept art or a mesh reference, then adapt it to your game version, available blocks, and build dimensions.</p>,
        },
      ]}
      faqs={[
        { question: "Can I turn a photo into a Minecraft build automatically?", answer: "No. The tool creates pixel-art and 3D mesh references; it does not generate a Minecraft schematic, select in-game blocks, or place a structure in a world." },
        { question: "Can I export an OBJ from a photo?", answer: "Yes. First convert the photo to pixel art, open the 3D view, and export the model as OBJ. Review the mesh and its material appearance in your target application." },
        { question: "What makes a good source photo?", answer: "A clear subject, strong contrast, and a simple background usually make a more legible block-art reference. Try a coarser pixel size if the result will be built from larger blocks." },
      ]}
      related={[
        { href: "/3d-pixel-art", label: "Explore the 3D pixel art maker" },
        { href: "/guides/photo-to-pixel-art", label: "How to turn a photo into pixel art" },
        { href: "/guides/image-to-3d-voxel-stl-glb", label: "Convert an image to a 3D voxel model" },
        { href: "/guides/pixel-art-color-palettes", label: "Choosing a color palette for pixel art" },
        { href: "/guides/pixel-art-export-sizes", label: "Pixel art export sizes and formats" },
      ]}
    />
  );
}
