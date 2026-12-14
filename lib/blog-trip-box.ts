/**
 * The trip a blog guide is written about, linked from a box after the guide's
 * introduction.
 *
 * A guide about one trip ("Best Time for the Everest Base Camp Trek") used to
 * reach the trip only through in-text links and the cards at the foot of the
 * page. The box puts it near the top, where a reader deciding to book looks
 * first, with the length, grade and lowest group price beside the link — the
 * same figures the trip page prints.
 *
 * A general guide (seasons, permits, packing for Nepal) gets no box: it is
 * about no single trip, and its related trips are listed at the end.
 */
import { priceRange } from "@/lib/pricing";
import { tripName } from "@/lib/trip-summary";

export type TripBoxTrek = {
  slug: string;
  title: string;
  duration: number;
  difficulty: string;
  price: number;
  pricingTiers?: { pricePerPerson: number }[];
  category: { slug: string } | null;
};

/** Slug words that name no particular trip. */
const GENERIC = new Set(["trek", "trekking", "tour", "trip", "with", "and", "the", "of", "in", "from", "to", "via", "by", "climbing", "nepal", "day", "days"]);

/**
 * The guide's own trip: its first related trip, when the guide's slug carries
 * that trip's name — at least two of its distinctive words and two in three of
 * them. A trip named by one word and a generic one ("kathmandu-day-tour") needs
 * its whole slug, or every guide that mentions the city would get its box. A
 * comparison ("…-vs-…") is about two trips, and gets none.
 */
export function guideTrip<T extends { slug: string }>(postSlug: string, treks: T[]): T | null {
  const trek = treks[0];
  if (!trek || /(?:^|-)vs(?:-|$)/.test(postSlug)) return null;
  const postWords = new Set(postSlug.split("-"));
  const words = trek.slug.split("-").filter((word) => !GENERIC.has(word) && !/^\d+$/.test(word));
  if (words.length === 0) return null;
  if (words.length === 1) return `-${postSlug}-`.includes(`-${trek.slug}-`) ? trek : null;
  const shared = words.filter((word) => postWords.has(word)).length;
  return shared >= 2 && shared / words.length >= 2 / 3 ? trek : null;
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function tripBoxHtml(trek: TripBoxTrek): string {
  const href = escapeHtml(`/${trek.category?.slug}/${trek.slug}`);
  const name = escapeHtml(tripName(trek.title));
  const grade = trek.difficulty ? trek.difficulty.charAt(0).toUpperCase() + trek.difficulty.slice(1) : "";
  // The lowest group price: the "From" figure on the cards and the trip page.
  const price = priceRange(trek.price, trek.pricingTiers).min;
  const facts = [
    trek.duration > 0 ? `${trek.duration} ${trek.duration === 1 ? "Day" : "Days"}` : "",
    escapeHtml(grade),
    price > 0 ? `From USD ${Math.round(price).toLocaleString("en-US")} per person` : "",
  ].filter(Boolean);
  return [
    `<aside class="trip-box" aria-label="Plan this trip with us">`,
    `<p class="trip-box-eyebrow">Plan this trip with us</p>`,
    `<p class="trip-box-title"><a href="${href}">${name}</a></p>`,
    facts.length > 0 ? `<p class="trip-box-facts">${facts.join(" · ")}</p>` : "",
    `<p class="trip-box-cta"><a href="${href}">See the itinerary, departure dates and what is included →</a></p>`,
    `</aside>`,
  ].join("");
}

/**
 * `box` placed after the introduction: before the article's first top-level
 * section heading, or after its first paragraph when it has none.
 */
export function insertAfterIntro(html: string, box: string): string {
  const heading = html.search(/<h2[\s>]/i);
  if (heading > 0) return `${html.slice(0, heading)}${box}${html.slice(heading)}`;
  const firstParagraph = html.search(/<\/p>/i);
  if (firstParagraph !== -1) return `${html.slice(0, firstParagraph + 4)}${box}${html.slice(firstParagraph + 4)}`;
  return heading === 0 ? `${box}${html}` : html;
}
