import { describe, expect, it } from "vitest";
import { brandedTitle, SITE_NAME } from "@/lib/seo";

describe("brandedTitle", () => {
  it("appends the brand once", () => {
    expect(brandedTitle("Contact Us").absolute).toBe(`Contact Us | ${SITE_NAME}`);
    expect(brandedTitle(`About ${SITE_NAME}`).absolute).toBe(`About ${SITE_NAME}`);
  });

  it("drops the brand when it would push the title past the limit", () => {
    const trip = "Everest Base Camp Trek – 14 Days: Itinerary & Cost";
    expect(brandedTitle(trip).absolute).toBe(trip);
    expect(brandedTitle("Helambu Trek").absolute).toBe(`Helambu Trek | ${SITE_NAME}`);
    expect(brandedTitle(trip, { maxLength: 100 }).absolute).toBe(`${trip} | ${SITE_NAME}`);
  });
});
