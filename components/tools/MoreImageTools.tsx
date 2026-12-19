import Link from "next/link";
import { ArrowLeftRight, Crop, Eraser, FileDown, Scaling, Sparkles } from "lucide-react";

const tools = [
  { href: "/image-compressor", title: "Compress", icon: FileDown },
  { href: "/image-resizer", title: "Resize", icon: Scaling },
  { href: "/image-converter", title: "Convert", icon: ArrowLeftRight },
  { href: "/image-cropper", title: "Crop", icon: Crop },
  { href: "/favicon-maker", title: "Favicon", icon: Sparkles },
  { href: "/background-remover", title: "Remove background", icon: Eraser },
] as const;

export default function MoreImageTools({ current }: { current: (typeof tools)[number]["href"] }) {
  return (
    <nav aria-label="More image tools" className="mx-auto max-w-6xl px-4 pb-6 sm:px-6">
      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <span className="mr-1 text-xs font-medium text-muted-foreground">More tools</span>
        {tools.map(({ href, title, icon: Icon }) => href === current ? (
          <span key={href} aria-current="page" className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-accent-cyan/30 bg-accent-cyan/10 px-3 text-xs font-semibold text-accent-cyan">
            <Icon size={14} aria-hidden="true" />{title}
          </span>
        ) : (
          <Link key={href} href={href} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-charcoal-800/40 px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-accent-cyan/40 hover:text-accent-ivory focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-cyan">
            <Icon size={14} className="text-accent-cyan" aria-hidden="true" />{title}
          </Link>
        ))}
      </div>
    </nav>
  );
}
