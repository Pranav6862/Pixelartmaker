import Link from "next/link";
import { ArrowLeftRight, Crop, Eraser, FileDown, Scaling, Sparkles } from "lucide-react";

const tools = [
  { href: "/image-compressor", title: "Image compressor", description: "Reduce file size and target a maximum KB limit.", icon: FileDown },
  { href: "/image-resizer", title: "Image resizer", description: "Set pixel dimensions or resize proportionally.", icon: Scaling },
  { href: "/image-converter", title: "Image converter", description: "Convert between common image formats.", icon: ArrowLeftRight },
  { href: "/image-cropper", title: "Image cropper", description: "Crop, rotate, and flip an image.", icon: Crop },
  { href: "/favicon-maker", title: "Favicon maker", description: "Create a downloadable website icon pack.", icon: Sparkles },
  { href: "/background-remover", title: "Background remover", description: "Make a transparent PNG cutout in your browser.", icon: Eraser },
] as const;

export default function MoreImageTools({ current }: { current: (typeof tools)[number]["href"] }) {
  return (
    <nav aria-label="More image tools" className="mx-auto max-w-6xl px-4 pb-6 sm:px-6">
      <h2 className="font-display text-lg font-semibold text-accent-ivory">More image tools</h2>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {tools.map(({ href, title, description, icon: Icon }) => (
          <li key={href}>
            {href === current ? (
              <div aria-current="page" className="h-full rounded-xl border border-accent-cyan/30 bg-accent-cyan/5 p-3">
                <span className="flex items-center gap-2 text-sm font-semibold text-accent-cyan"><Icon size={16} />{title}</span>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>
              </div>
            ) : (
              <Link href={href} className="block h-full rounded-xl border border-border bg-charcoal-800/50 p-3 transition-colors hover:border-accent-cyan/40 hover:bg-charcoal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-cyan">
                <span className="flex items-center gap-2 text-sm font-semibold text-accent-ivory"><Icon size={16} className="text-accent-cyan" />{title}</span>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
