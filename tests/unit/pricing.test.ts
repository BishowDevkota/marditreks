import { describe, expect, it } from "vitest";
import { formatPriceRange, offerValidity, priceRange, tripShippingDetails } from "@/lib/pricing";

describe("tripShippingDetails", () => {
  it("says what is true of a trip: no charge, delivered in Nepal, nothing in transit", () => {
    const details = tripShippingDetails();
    expect(details["@type"]).toBe("OfferShippingDetails");
    expect(details.shippingRate).toEqual({ "@type": "MonetaryAmount", value: 0, currency: "USD" });
    expect(details.shippingDestination).toEqual({ "@type": "DefinedRegion", addressCountry: "NP" });
    expect(details.deliveryTime.transitTime).toMatchObject({ minValue: 0, maxValue: 0, unitCode: "DAY" });
  });
});

describe("offerValidity", () => {
  it("runs from the start of this year to the end of next year", () => {
    expect(offerValidity(new Date("2026-12-05T06:00:00Z"))).toEqual({
      year: 2026,
      validFrom: "2026-01-01T00:00:00+05:45",
      priceValidUntil: "2027-12-31",
    });
  });

  it("moves on by a year each January, with no edit", () => {
    expect(offerValidity(new Date("2027-03-01T00:00:00Z"))).toMatchObject({
      validFrom: "2027-01-01T00:00:00+05:45",
      priceValidUntil: "2028-12-31",
    });
  });

  it("turns over at midnight in Nepal, not in UTC", () => {
    // 18:15 UTC on 31 December is already 00:00 on 1 January in Kathmandu.
    expect(offerValidity(new Date("2026-12-31T18:14:59Z")).year).toBe(2026);
    expect(offerValidity(new Date("2026-12-31T18:15:00Z")).year).toBe(2027);
  });

  it("never gives an end date in the past", () => {
    for (let month = 0; month < 12; month++) {
      const now = new Date(Date.UTC(2026, month, 28));
      expect(new Date(`${offerValidity(now).priceValidUntil}T23:59:59+05:45`) > now).toBe(true);
    }
  });
});

describe("priceRange", () => {
  it("spans the lowest group tier to the highest (the solo price)", () => {
    const tiers = [230, 205, 190, 180, 170, 165].map((pricePerPerson) => ({ pricePerPerson }));
    expect(priceRange(165, tiers)).toEqual({ min: 165, max: 230 });
    expect(formatPriceRange(priceRange(165, tiers))).toBe("$165 – $230");
  });

  it("falls back to the base price when there are no tiers", () => {
    expect(priceRange(1160, undefined)).toEqual({ min: 1160, max: 1160 });
    expect(formatPriceRange({ min: 1160, max: 1160 })).toBe("$1,160");
  });
});
