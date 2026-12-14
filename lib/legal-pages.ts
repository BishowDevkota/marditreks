import { prisma } from "@/lib/prisma";
import { getCachedOrFetch, cacheKeys, CACHE_TTL } from "@/lib/redis";
import { SITE_URL } from "@/lib/seo";

/**
 * The legal pages. Each is an ordinary CMS page (Admin → Pages) kept at a
 * fixed slug, so the admin edits the text and the site knows where to link:
 * the footer lists them, and the trip pages' return-policy markup points to
 * the terms. Both happen only while the page is published, so nothing ever
 * links to a draft or a deleted page.
 */
export const PRIVACY_SLUG = "privacy-and-policy";
export const TERMS_SLUG = "terms-and-conditions";

export const LEGAL_PAGES = [
  { slug: PRIVACY_SLUG, label: "Privacy Policy" },
  { slug: TERMS_SLUG, label: "Terms & Conditions" },
] as const;

export function isLegalPage(slug: string): boolean {
  return LEGAL_PAGES.some((page) => page.slug === slug);
}

/** Slugs of the legal pages that are published right now. */
export function getPublishedLegalSlugs(): Promise<string[]> {
  return getCachedOrFetch(
    cacheKeys.legalPages,
    async () => {
      const pages = await prisma.page.findMany({
        where: { slug: { in: LEGAL_PAGES.map((page) => page.slug) }, status: "published" },
        select: { slug: true },
      });
      return pages.map((page) => page.slug);
    },
    CACHE_TTL.DAILY
  );
}

/**
 * The return policy for a trip's Offer. Google requires a country and a
 * category for one nested in an Offer, and recommends a link to the policy.
 * A trek, tour or activity is a service: it cannot be returned once it has
 * started, and what a cancellation before departure refunds is set out in the
 * terms, which the link points to. The country is Nepal, where every trip is
 * delivered and whose law governs the terms.
 */
export function tripReturnPolicy() {
  return {
    "@type": "MerchantReturnPolicy",
    applicableCountry: "NP",
    returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
    merchantReturnLink: `${SITE_URL}/${TERMS_SLUG}`,
  };
}
