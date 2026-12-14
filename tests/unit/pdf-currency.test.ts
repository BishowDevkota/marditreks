import { describe, expect, it } from "vitest";
import { DEFAULT_CURRENCY, formatPrice, packageFromTrip, type TripForPdf } from "@/lib/pdf-package";

const trip: TripForPdf = {
  title: "Test Trek",
  heroImage: null,
  duration: 12,
  difficulty: "moderate",
  bestTime: null,
  maxAltitude: null,
  overview: "",
  inclusions: "",
  exclusions: "",
  addons: JSON.stringify([{ title: "Porter", description: "", unit: "day", pricePerUnit: 25 }]),
  customSections: null,
  sectionData: null,
  sectionOrder: null,
  itinerary: [],
  pricingTiers: [{ groupSize: "1-2", pricePerPerson: 1500 }],
  faqs: [],
};

describe("formatPrice (PDF builder currency)", () => {
  it("puts a symbol right before the figures", () => {
    expect(formatPrice(1200, "$")).toBe("$1,200");
    expect(formatPrice(150000, "₹")).toBe("₹150,000");
    expect(formatPrice(1850, "A$")).toBe("A$1,850");
    expect(formatPrice(990, "€")).toBe("€990");
  });

  it("spaces a code or an abbreviation off the figures", () => {
    expect(formatPrice(1200, "INR")).toBe("INR 1,200");
    expect(formatPrice(1200, "AUD")).toBe("AUD 1,200");
    expect(formatPrice(1200, "Rs.")).toBe("Rs. 1,200");
  });

  it("trims what was typed and copes with no currency or no amount", () => {
    expect(formatPrice(1200, "  ₹ ")).toBe("₹1,200");
    expect(formatPrice(1200, "")).toBe("1,200");
    expect(formatPrice(Number.NaN, "$")).toBe("$0");
  });

  it("gives Pricing and Add-ons each a currency of their own, starting in US dollars", () => {
    const { sections } = packageFromTrip(trip, { hasRoute: false, hasSimilarTreks: false });
    const pricing = sections.find((section) => section.kind === "pricing");
    const addons = sections.find((section) => section.kind === "addons");
    expect(DEFAULT_CURRENCY).toBe("$");
    expect(pricing?.kind === "pricing" && pricing.currency).toBe("$");
    expect(addons?.kind === "addons" && addons.currency).toBe("$");
  });
});
