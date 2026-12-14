import { describe, expect, it } from "vitest";
import {
  HERO_INTERVAL_DEFAULT,
  HERO_INTERVAL_MAX,
  HERO_INTERVAL_MIN,
  HERO_SLIDES_MAX,
  heroInterval,
  parseHeroSlides,
  resolveHeroSlides,
} from "@/lib/hero-slides";

describe("parseHeroSlides", () => {
  it("keeps slides in order and trims their fields", () => {
    expect(
      parseHeroSlides([
        { imageId: " mardi/one ", alt: " Machhapuchhre at dawn " },
        { imageId: "mardi/two" },
      ])
    ).toEqual([
      { imageId: "mardi/one", alt: "Machhapuchhre at dawn" },
      { imageId: "mardi/two", alt: "" },
    ]);
  });

  it("reads the JSON the admin form posts", () => {
    expect(parseHeroSlides(JSON.stringify([{ imageId: "a", alt: "b" }]))).toEqual([{ imageId: "a", alt: "b" }]);
  });

  it("drops slides without a photo and anything malformed", () => {
    expect(
      parseHeroSlides([null, "a", 3, { imageId: "" }, { imageId: "   " }, { imageId: 7 }, { alt: "x" }, { imageId: "ok" }])
    ).toEqual([{ imageId: "ok", alt: "" }]);
  });

  it("returns no slides for bad input", () => {
    expect(parseHeroSlides(undefined)).toEqual([]);
    expect(parseHeroSlides("not json")).toEqual([]);
    expect(parseHeroSlides({ imageId: "a" })).toEqual([]);
  });

  it("keeps only the photo and its description, dropping any other saved field", () => {
    expect(
      parseHeroSlides([{ imageId: "a", alt: "x", credit: "Someone, CC BY-SA 4.0", creditUrl: "https://x.test/" }])
    ).toEqual([{ imageId: "a", alt: "x" }]);
  });

  it("caps the number of slides and the alt text length", () => {
    const many = Array.from({ length: HERO_SLIDES_MAX + 5 }, (_, i) => ({ imageId: `p${i}`, alt: "x".repeat(500) }));
    const slides = parseHeroSlides(many);
    expect(slides).toHaveLength(HERO_SLIDES_MAX);
    expect(slides[0].alt).toHaveLength(200);
  });
});

describe("resolveHeroSlides", () => {
  it("prefers the saved slides", () => {
    expect(resolveHeroSlides([{ imageId: "a" }], "legacy")).toEqual([{ imageId: "a", alt: "" }]);
  });

  it("falls back to the single hero image saved before the carousel", () => {
    expect(resolveHeroSlides(undefined, "legacy")).toEqual([{ imageId: "legacy", alt: "" }]);
    expect(resolveHeroSlides([], "legacy")).toEqual([{ imageId: "legacy", alt: "" }]);
  });

  it("is empty when there is no photo at all", () => {
    expect(resolveHeroSlides(undefined, null)).toEqual([]);
    expect(resolveHeroSlides([], "  ")).toEqual([]);
  });
});

describe("heroInterval", () => {
  it("uses the default for missing or bad values", () => {
    expect(heroInterval(undefined)).toBe(HERO_INTERVAL_DEFAULT);
    expect(heroInterval("")).toBe(HERO_INTERVAL_DEFAULT);
    expect(heroInterval("abc")).toBe(HERO_INTERVAL_DEFAULT);
    expect(heroInterval(NaN)).toBe(HERO_INTERVAL_DEFAULT);
  });

  it("reads numbers and numeric strings, rounded and kept in range", () => {
    expect(heroInterval(8)).toBe(8);
    expect(heroInterval("7.6")).toBe(8);
    expect(heroInterval(1)).toBe(HERO_INTERVAL_MIN);
    expect(heroInterval(0)).toBe(HERO_INTERVAL_MIN);
    expect(heroInterval(99)).toBe(HERO_INTERVAL_MAX);
  });
});
