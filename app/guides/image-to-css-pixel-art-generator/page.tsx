import type { Metadata } from "next";
import { asciiMeta } from "@/lib/seo";
import SeoGuidePage from "@/components/marketing/SeoGuidePage";

const path = "/guides/image-to-css-pixel-art-generator";
const description = "Convert an image to pixel art and export a CSS snippet that displays the result with crisp pixel rendering. The conversion runs in your browser.";

export const metadata: Metadata = {
  title: "Image to CSS Pixel Art Generator",
  description: asciiMeta(description),
  alternates: process.env.NEXT_PUBLIC_SITE_URL ? { canonical: path } : undefined,
};

export default function ImageToCssPixelArtGuide() {
  return (
    <SeoGuidePage
      path={path}
      title="Image to CSS pixel art generator"
      eyebrow="Web export guide"
      description={description}
      lead="Convert an image into pixel art, then copy a CSS snippet for displaying the result on a web page. Pixel Art Maker creates the preview and CSS export in your browser; the generated snippet embeds the PNG result as a data URL."
      sections={[
        {
          heading: "What the CSS export contains",
          body: <p>The CSS export defines a <code>.pixel-art-garden</code> class with dimensions, an aspect ratio, a data-URL background image, and <code>image-rendering: pixelated</code>. It provides a compact way to paste a converted image into a web project without separately linking the PNG file.</p>,
        },
        {
          heading: "How to create the snippet",
          body: <p>Open the editor, select an image, and adjust the pixel size, palette, color limit, and dithering until the result looks right. Open the code export, choose CSS, and copy the generated snippet into your stylesheet. Apply the <code>pixel-art-garden</code> class to the element where you want the image to appear, then test its size and sharpness in your layout.</p>,
        },
        {
          heading: "Understand the trade-offs",
          body: <p>This generator outputs CSS for a pixelated image background; it does not create a separate HTML element for every pixel or a responsive image service. Because the PNG is embedded as a data URL, the CSS snippet grows with the image. For large assets or production sites, consider exporting a PNG separately and referencing it from your stylesheet instead. Check the generated dimensions and adapt the class name to avoid conflicts in your project.</p>,
        },
      ]}
      faqs={[
        { question: "Does the CSS export create each pixel as a separate HTML element?", answer: "No. It embeds the rendered PNG in a CSS background and uses image-rendering: pixelated to keep the image crisp when scaled." },
        { question: "Can I use the CSS snippet in my website?", answer: "Yes. Copy the CSS export into your stylesheet and apply its class to an element. Review the generated width and embedded data URL for your project's needs." },
        { question: "Does my image upload to make the CSS?", answer: "The built-in image conversion and CSS snippet generation run in your browser. The selected image is not intentionally uploaded to a Pixel Art Maker image-processing service." },
      ]}
      related={[
        { href: "/pixel-art-editor", label: "Open the image-to-pixel-art editor" },
        { href: "/guides/pixel-art-export-sizes", label: "Compare pixel art export formats" },
        { href: "/guides/image-to-3d-voxel-stl-glb", label: "Convert an image to a 3D voxel model" },
        { href: "/guides/photo-to-pixel-art", label: "How to turn a photo into pixel art" },
      ]}
    />
  );
}
