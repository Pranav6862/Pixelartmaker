import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { relatedCardsFor } from "@/lib/guides";

/**
 * "Keep going" cards at the end of a guide.
 *
 * Sits outside the `prose-pixel` article on purpose: the cards reuse the same
 * surface classes as the guides hub, and prose link styling would otherwise
 * leak into them.
 */
export default function RelatedGuides({ current }: { current: string }) {
  const cards = relatedCardsFor(current);
  if (cards.length === 0) return null;

  return (
    <section className="mx-auto mt-14 max-w-3xl border-t border-white/5 pt-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.17em] text-accent-emerald">Keep going</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {cards.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="group flex h-full flex-col rounded-2xl border border-white/5 bg-charcoal-800 p-4 transition hover:-translate-y-0.5 hover:border-accent-cyan/30"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-accent-emerald">{card.kind}</p>
            <h2 className="mt-2 text-sm font-semibold leading-5 text-accent-ivory group-hover:text-accent-cyan">{card.title}</h2>
            <p className="mt-1.5 text-xs leading-5 text-muted-foreground">{card.description}</p>
            <span className="mt-auto inline-flex items-center gap-1 pt-3 text-[11px] font-semibold text-accent-cyan">
              {card.kind === "Tool" ? "Open tool" : "Read guide"} <ArrowUpRight size={12} />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
