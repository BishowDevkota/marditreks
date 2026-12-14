/**
 * Single source of truth for turning a trek's group-size pricing tiers into a
 * per-person price.
 *
 * This used to be implemented three times — once in the pricing calculator,
 * once in the booking page, and not at all on the server, which simply charged
 * the flat `trek.price`. The client quoted the tier price and the server stored
 * the base price, so every booking on a trek with tiers was written to the
 * database at the wrong total.
 */

export type PricingTierLike = {
  groupSize: string;
  pricePerPerson: number;
};

/**
 * The per-person price range a trip card shows: the lowest group tier (the
 * headline "From" price) up to the highest, which is the solo price. Falls back
 * to `basePrice` alone when there are no tiers — including rows read from a
 * cache written before the tiers were selected.
 */
export function priceRange(
  basePrice: number,
  tiers: { pricePerPerson: number }[] | null | undefined
): { min: number; max: number } {
  const prices = (tiers ?? []).map((tier) => tier.pricePerPerson).filter((price) => price > 0);
  if (prices.length === 0) return { min: basePrice, max: basePrice };
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

/** "$1,160 – $1,520", or just "$1,160" when every tier costs the same. */
export function formatPriceRange({ min, max }: { min: number; max: number }): string {
  return max > min ? `$${min.toLocaleString()} – $${max.toLocaleString()}` : `$${min.toLocaleString()}`;
}

/** The calendar year in Nepal, where the prices are set (UTC+05:45, no daylight saving). */
function nepalYear(now: Date): number {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kathmandu", year: "numeric" }).format(now));
}

/**
 * When the published prices are valid, for the trip pages' Offer markup and
 * the pricing heading ("… Cost 2026–2027"): from the start of this year to the
 * end of next year. Worked out from the date at every render, so both dates
 * move on by a year each January without anyone touching them, and the end
 * date is always at least twelve months away — never in the past, even on a
 * page that has been cached for a while.
 */
export function offerValidity(now: Date = new Date()) {
  const year = nepalYear(now);
  return {
    year,
    /** A date and time with Nepal's offset, as Google recommends for validFrom. */
    validFrom: `${year}-01-01T00:00:00+05:45`,
    /** schema.org types priceValidUntil as a Date, so it carries no time. */
    priceValidUntil: `${year + 1}-12-31`,
  };
}

/**
 * Offer.shippingDetails for a trip. Nothing is posted: a trek, tour or
 * activity is delivered in person, in Nepal. So the values that are true are
 * no charge, Nepal as the destination, a booking confirmed within a day (the
 * contact page promises a reply within 24 hours) and nothing in transit.
 * Google's merchant listings ask for this field even for services.
 */
export function tripShippingDetails() {
  return {
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: 0, currency: "USD" },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "NP" },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
      transitTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 0, unitCode: "DAY" },
    },
  };
}

/** A tier that reaches this many people ("15-100") has no real upper limit. */
const OPEN_ENDED_TIER = 50;

/**
 * How a tier is printed for travellers: "1-1" → "1", "2-4" → "2–4", and an
 * open-ended top tier "15-100" → "15+". The stored label stays as it is (the
 * booking maths reads it); "100" was a database ceiling, never a group size,
 * and printed as one it read as if groups of 100 trek together — at odds with
 * the twelve-person groups the FAQs describe.
 */
export function tierLabel(label: string): string {
  const { min, max } = parseTierRange(label);
  if (max >= OPEN_ENDED_TIER) return `${min}+`;
  if (max <= min) return String(min);
  return `${min}–${max}`;
}

/** Parses tier labels like "5-7", "15-100" or "1" into a numeric range. */
export function parseTierRange(label: string): { min: number; max: number } {
  const range = label.match(/(\d+)\s*-\s*(\d+)/);
  if (range) return { min: parseInt(range[1], 10), max: parseInt(range[2], 10) };
  const single = label.match(/(\d+)/);
  if (single) {
    const value = parseInt(single[1], 10);
    return { min: value, max: value };
  }
  return { min: 1, max: 1 };
}

/**
 * Resolves the per-person price for `groupSize`, falling back to `basePrice`
 * when the trek has no tiers configured.
 */
export function getPriceForGroupSize(
  tiers: PricingTierLike[] | null | undefined,
  groupSize: number,
  basePrice: number
): number {
  if (!tiers?.length) return basePrice;

  for (const tier of tiers) {
    const { min, max } = parseTierRange(tier.groupSize);
    if (groupSize >= min && groupSize <= max) return tier.pricePerPerson;
  }

  // No tier covers this size. Tiers reach us ordered by a STRING sort of the
  // label ("1-1", "11-14", "15-100", "2-4", "5-7", "8-10"), so the last element
  // is not the top tier — pick the one with the widest upper bound instead.
  const widest = tiers.reduce((best, tier) =>
    parseTierRange(tier.groupSize).max > parseTierRange(best.groupSize).max ? tier : best
  );
  return widest.pricePerPerson;
}
