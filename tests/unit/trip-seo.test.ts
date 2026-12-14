import { describe, expect, it } from "vitest";
import { tripHeroFacts, tripMetaDescription, tripMetaTitle } from "@/lib/trip-seo";
import { tierLabel } from "@/lib/pricing";
import { linkAuthorities } from "@/lib/authority-links";
import { guideTrip, insertAfterIntro, tripBoxHtml } from "@/lib/blog-trip-box";

describe("tripMetaTitle", () => {
  it("adds the from price when it fits", () => {
    expect(tripMetaTitle("Helambu Trek – 5 Days: Itinerary & Cost", 350)).toBe("Helambu Trek – 5 Days: Itinerary & Cost from $350");
  });

  it("drops the dash before the duration to make room", () => {
    expect(tripMetaTitle("Everest Base Camp Trek – 12 Days: Itinerary & Cost", 1160)).toBe(
      "Everest Base Camp Trek 12 Days: Itinerary & Cost from $1,160"
    );
  });

  it("replaces a bare ': Cost' ending with the figure", () => {
    expect(tripMetaTitle("Annapurna Base Camp Trek from Pokhara – 5 Days: Cost", 355)).toBe(
      "Annapurna Base Camp Trek from Pokhara – 5 Days from $355"
    );
  });

  it("keeps the stored title when nothing fits, or it already names a price", () => {
    const long = "Makalu Base Camp with Sherpani Col and Mera Peak Climbing";
    expect(tripMetaTitle(long, 5200)).toBe(long);
    expect(tripMetaTitle("Bungee Jump in Kushma: Price & Booking", 90)).toBe("Bungee Jump in Kushma: Price & Booking");
    expect(tripMetaTitle("Helambu Trek – 5 Days: Itinerary & Cost", 0)).toBe("Helambu Trek – 5 Days: Itinerary & Cost");
  });

  it("never exceeds the limit", () => {
    for (const title of [
      "Annapurna Circuit with Tilicho Lake Trek – 11 Days: Cost",
      "Everest Base Camp Trek with Helicopter Return – 9 Days: Cost",
      "Mardi Himal Trek from Pokhara – 5 Days: Itinerary & Cost",
    ]) {
      expect(tripMetaTitle(title, 12345).length).toBeLessThanOrEqual(60);
    }
  });
});

describe("tripMetaDescription", () => {
  it("adds the price as a closing sentence when there is room", () => {
    expect(tripMetaDescription("Trek to Poon Hill for sunrise over Dhaulagiri.", 199)).toBe(
      "Trek to Poon Hill for sunrise over Dhaulagiri. From USD 199 per person."
    );
  });

  it("falls back to the short form, then to the text alone", () => {
    const base = "x".repeat(140) + ".";
    expect(tripMetaDescription(base, 1160)).toBe(`${base} From USD 1,160.`);
    const full = "y".repeat(150) + ".";
    expect(tripMetaDescription(full, 1160)).toBe(full);
  });

  it("leaves descriptions that already quote a price or were cut short", () => {
    expect(tripMetaDescription("Groups from USD 355 per person.", 355)).toBe("Groups from USD 355 per person.");
    expect(tripMetaDescription("A long walk through…", 355)).toBe("A long walk through…");
  });
});

describe("tripHeroFacts", () => {
  it("joins length, route and grade", () => {
    expect(tripHeroFacts({ duration: 12, subtitle: "Kathmandu to Kathmandu", difficulty: "moderate" })).toBe(
      "12 Days · Kathmandu to Kathmandu · Moderate"
    );
    expect(tripHeroFacts({ duration: 1, subtitle: null, difficulty: "easy" })).toBe("1 Day · Easy");
  });
});

describe("linkAuthorities across a page's sections", () => {
  it("links each body once per page when the sections share a set", () => {
    const done = new Set<string>();
    const overview = linkAuthorities("<p>The trail enters Sagarmatha National Park at Monjo.</p>", done);
    const later = linkAuthorities("<p>Sagarmatha National Park charges an entry fee.</p>", done);
    expect(overview).toContain('<a href="https://whc.unesco.org/en/list/120/" target="_blank" rel="noopener noreferrer">Sagarmatha National Park</a>');
    expect(later).not.toContain("<a ");
  });

  it("links Lumbini the place, not names that start with it", () => {
    expect(linkAuthorities("<p>The Lumbini Lions won again.</p>")).not.toContain("<a ");
    expect(linkAuthorities("<p>Lumbini Province hosts it.</p>")).not.toContain("<a ");
    expect(linkAuthorities("<p>Drive on to Lumbini, the birthplace of the Buddha.</p>")).toContain('href="https://whc.unesco.org/en/list/666/"');
  });

  it("links a conservation area to the trust that runs it", () => {
    expect(linkAuthorities("<p>You need an Annapurna Conservation Area permit.</p>")).toContain(
      'href="https://ntnc.org.np/project/annapurna-conservation-area-project-acap"'
    );
  });
});

describe("tierLabel", () => {
  it("prints tiers the way travellers read them", () => {
    expect(tierLabel("1-1")).toBe("1");
    expect(tierLabel("2-4")).toBe("2–4");
    expect(tierLabel("15-100")).toBe("15+");
    expect(tierLabel("6")).toBe("6");
  });
});

describe("blog trip box", () => {
  const ebc = { slug: "everest-base-camp-trek" };
  it("finds the trip a guide is about from its slug", () => {
    expect(guideTrip("best-time-for-everest-base-camp-trek", [ebc])).toBe(ebc);
    expect(guideTrip("everest-base-camp-packing-list", [ebc])).toBe(ebc);
    expect(guideTrip("nepal-trekking-packing-list", [ebc])).toBeNull();
    expect(guideTrip("everest-base-camp-vs-annapurna-base-camp", [ebc])).toBeNull();
    expect(guideTrip("arriving-in-kathmandu-first-48-hours", [{ slug: "kathmandu-day-tour" }])).toBeNull();
  });

  it("goes after the introduction, before the first section", () => {
    expect(insertAfterIntro("<p>Intro.</p><h2>One</h2><p>Body.</p>", "<aside></aside>")).toBe(
      "<p>Intro.</p><aside></aside><h2>One</h2><p>Body.</p>"
    );
    expect(insertAfterIntro("<p>Intro.</p><p>More.</p>", "<aside></aside>")).toBe("<p>Intro.</p><aside></aside><p>More.</p>");
  });

  it("links the trip with its length, grade and lowest group price", () => {
    const html = tripBoxHtml({
      slug: "everest-base-camp-trek",
      title: "Everest Base Camp Trek",
      duration: 12,
      difficulty: "moderate",
      price: 1450,
      pricingTiers: [{ pricePerPerson: 1450 }, { pricePerPerson: 1160 }],
      category: { slug: "trekking" },
    });
    expect(html).toContain('<a href="/trekking/everest-base-camp-trek">Everest Base Camp Trek</a>');
    expect(html).toContain("12 Days · Moderate · From USD 1,160 per person");
  });
});
