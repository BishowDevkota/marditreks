/**
 * A trip page's title and meta description, with its "from" price.
 *
 * The stored titles carry the words people book with ("Everest Base Camp Trek
 * – 12 Days: Itinerary & Cost"). The price that answers "cost" is added here,
 * at render time, from the same tiers the page prints — so the title can never
 * quote a price the page no longer charges. It is the lowest group tier, the
 * "From $…" shown on the cards and in the Offer markup.
 *
 * Nothing is added when it would push the text past the length Google shows:
 * the stored wording always wins over the price.
 */
import { TITLE_MAX, plainText } from "@/lib/seo";

/** Google cuts a snippet at about this many characters. */
export const DESCRIPTION_MAX = 160;

const usdShort = (amount: number) => `$${Math.round(amount).toLocaleString("en-US")}`;
const usdLong = (amount: number) => `USD ${Math.round(amount).toLocaleString("en-US")}`;

/** "… – 12 Days: …" → "… 12 Days: …", the shorter form when the dash costs the fit. */
const withoutDash = (title: string) => title.replace(/\s[–-]\s(\d+\s+(?:Days?|Nights?|Hours?))/i, " $1");

/**
 * The page title with the price added where it fits:
 *
 *   "Helambu Trek – 5 Days: Itinerary & Cost"
 *     → "Helambu Trek – 5 Days: Itinerary & Cost from $350"
 *   "Everest Base Camp Trek – 12 Days: Itinerary & Cost"   (62 with the price)
 *     → "Everest Base Camp Trek 12 Days: Itinerary & Cost from $1,160"
 *   "Annapurna Base Camp Trek from Pokhara – 5 Days: Cost"
 *     → "Annapurna Base Camp Trek from Pokhara – 5 Days from $355"
 *
 * A title that already names a price ("…: Price & Booking") is left alone.
 */
export function tripMetaTitle(stored: string, fromPrice: number, max = TITLE_MAX): string {
  const title = plainText(stored);
  if (!(fromPrice > 0) || /\$\s?\d|\bUSD\b|\bPrice\b/i.test(title)) return title;
  const price = usdShort(fromPrice);
  // ": Cost" was the ending that fitted when the title had no figure; the figure
  // says the same thing, so it gives way before the dash does.
  const bare = /:\s*Cost$/i.test(title) ? title.replace(/:\s*Cost$/i, "") : null;
  const candidates = [title, bare, withoutDash(title), bare && withoutDash(bare)]
    .filter((candidate): candidate is string => Boolean(candidate))
    .map((candidate) => `${candidate} from ${price}`);
  return candidates.find((candidate) => candidate.length <= max) ?? title;
}

/**
 * The meta description with "From USD 1,160 per person." added when there is
 * room, or the shorter "From USD 1,160." — a snippet that states the price
 * answers the searcher's next question before the click. A description that
 * already quotes a price, or that was cut short ("…"), is left as it is.
 */
export function tripMetaDescription(description: string, fromPrice: number, max = DESCRIPTION_MAX): string {
  const text = plainText(description);
  if (!(fromPrice > 0) || !text || /…$|\.\.\.$/.test(text) || /\$\s?\d|\bUSD\s?\d/i.test(text)) return text;
  const sentence = /[.!?]$/.test(text) ? text : `${text}.`;
  const price = usdLong(fromPrice);
  return [`${sentence} From ${price} per person.`, `${sentence} From ${price}.`].find((c) => c.length <= max) ?? text;
}

/** The facts under a trip's <h1>: "12 Days · Kathmandu to Kathmandu · Moderate". */
export function tripHeroFacts(trip: { duration: number; subtitle?: string | null; difficulty?: string | null }): string {
  const days = trip.duration > 0 ? `${trip.duration} ${trip.duration === 1 ? "Day" : "Days"}` : "";
  const grade = trip.difficulty?.trim() ? trip.difficulty.trim().charAt(0).toUpperCase() + trip.difficulty.trim().slice(1) : "";
  return [days, trip.subtitle?.trim() ?? "", grade].filter(Boolean).join(" · ");
}
