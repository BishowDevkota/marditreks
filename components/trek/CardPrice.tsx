import { Tag } from "lucide-react";
import { formatPriceRange } from "@/lib/pricing";

/**
 * The price on a trip card, on the same row as the duration: a price-tag icon
 * as tall as the figures, then "$1,160 – $1,520" per person, lowest group tier
 * to the solo price (see priceRange in lib/pricing.ts). `ml-auto` keeps it on
 * the right when a narrow card wraps it below the duration.
 */
export function CardPrice({ min, max }: { min: number; max: number }) {
  return (
    <span className="ml-auto flex items-center gap-2 whitespace-nowrap text-xl font-black text-foreground">
      <Tag className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
      <span>
        <span className="sr-only">Price per person: </span>
        {formatPriceRange({ min, max })}
      </span>
    </span>
  );
}
