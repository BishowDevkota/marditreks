import { describe, expect, it, vi } from "vitest";

// Only the pure parts are tested here; the database read is not.
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/redis", () => ({ getCachedOrFetch: vi.fn(), cacheKeys: {}, CACHE_TTL: {} }));
// Client-only pieces the hero renders; their own markup is not under test.
vi.mock("@/components/search/SearchBar", () => ({ SearchBar: () => null }));
import { renderToStaticMarkup } from "react-dom/server";
import { CmsPage, fallbackHeroImage } from "@/components/pages/CmsPage";
import { LEGAL_PAGES, TERMS_SLUG, isLegalPage, tripReturnPolicy } from "@/lib/legal-pages";

const page = {
  title: "Terms and Conditions",
  slug: TERMS_SLUG,
  heroImage: null,
  heroDescription: "Booking and refund terms.",
  metaDescription: null,
  updatedAt: "2026-12-05T06:00:00.000Z",
  content: [
    "<h1>Stray title</h1>",
    "<h2>Booking and deposit</h2><p>A 10% deposit.</p>",
    "<h2>Cancellation &amp; refunds</h2><h3>If you cancel</h3><p>By email.</p>",
    "<h2>Contact us</h2><p>Email us.</p>",
    "<script>alert(1)</script>",
  ].join(""),
};

describe("CmsPage", () => {
  const html = renderToStaticMarkup(<CmsPage page={page} heroImage={null} showUpdated />);

  it("lists each h2 section in the contents, linked to the id its heading gets", () => {
    expect(html).toContain('href="#booking-and-deposit"');
    expect(html).toContain('<h2 id="booking-and-deposit">');
    // The contents read "&", not "&amp;amp;".
    expect(html).toMatch(/href="#cancellation-amp-refunds"[^>]*>[\s\S]*?Cancellation &amp; refunds</);
    // Only one list of contents: no second copy inside the text.
    expect(html.match(/aria-label="Contents"/g)).toHaveLength(1);
  });

  it("keeps one h1, the hero's title, and strips scripts from the CMS text", () => {
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).not.toContain("alert(1)");
  });

  it("shows when the page last changed, in Nepal time, only when asked", () => {
    expect(html).toContain('<time dateTime="2026-12-05T06:00:00.000Z">December 5, 2026</time>');
    expect(renderToStaticMarkup(<CmsPage page={page} heroImage={null} />)).not.toContain("Last updated");
  });

  it("runs the text centred, with no contents, when there are fewer than two sections", () => {
    const short = renderToStaticMarkup(<CmsPage page={{ ...page, content: "<p>Short.</p>" }} heroImage={null} />);
    expect(short).not.toContain('aria-label="Contents"');
  });

  it("falls back to the About page's hero photo, then Contact's, then the blog's", () => {
    expect(fallbackHeroImage({ about: { hero: { backgroundImage: "a" } }, contact: { hero: { backgroundImage: "c" } } })).toBe("a");
    expect(fallbackHeroImage({ about: { hero: { backgroundImage: " " } }, blog: { hero: { backgroundImage: "b" } } })).toBe("b");
    expect(fallbackHeroImage(null)).toBeNull();
  });
});

describe("legal pages", () => {
  it("are the two fixed slugs", () => {
    expect(LEGAL_PAGES.map((p) => p.slug)).toEqual(["privacy-and-policy", "terms-and-conditions"]);
    expect(isLegalPage("terms-and-conditions")).toBe(true);
    expect(isLegalPage("about")).toBe(false);
  });

  it("give trips a return policy that Google accepts inside an Offer, linking the terms", () => {
    expect(tripReturnPolicy()).toMatchObject({
      "@type": "MerchantReturnPolicy",
      applicableCountry: "NP",
      returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
    });
    expect(tripReturnPolicy().merchantReturnLink).toMatch(/\/terms-and-conditions$/);
  });
});
