import type { PageContent } from "@/lib/page-content";

/** A page where travellers review the company: its Tripadvisor listing, its Google Business Profile. */
export type ReviewProfile = { name: string; href: string };

/**
 * The company's review profiles, from the footer's "Recommended On" badges in
 * the CMS (Admin → Page Manager → Footer): every badge given a link. One
 * source for the footer logos, the trip pages' Guest Reviews section, the home
 * page and the Organization's `sameAs`, so they always point to the same pages.
 */
export function reviewProfiles(pageContent: PageContent | null | undefined): ReviewProfile[] {
  const items: unknown = pageContent?.footer?.recommendedOn;
  if (!Array.isArray(items)) return [];
  return items.flatMap((item) => {
    const name = typeof item?.name === "string" ? item.name.trim() : "";
    const href = typeof item?.href === "string" ? item.href.trim() : "";
    return name && /^https:\/\//i.test(href) ? [{ name: displayName(name), href }] : [];
  });
}

/** The brand writes its name "Tripadvisor"; the CMS badge says "TripAdvisor". */
function displayName(name: string): string {
  return /^tripadvisor$/i.test(name) ? "Tripadvisor" : name;
}
