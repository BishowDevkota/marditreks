/**
 * The home hero's photos, set in Admin -> Page Manager -> Home and kept in
 * pageContent.home.hero.slides. Two or more make the hero a carousel; one is a
 * still photo; with none, the hero shows the still of the globe.
 *
 * The first photo is also saved as HomePageSettings.heroImage, the one hero
 * image the share card, the sitemap and the media library read.
 */
export interface HeroSlide {
  /** A Cloudinary public ID, or a full URL. */
  imageId: string;
  /** Describes the photo. Empty falls back to the headline. */
  alt: string;
}

export const HERO_SLIDES_MAX = 10;
export const HERO_ALT_MAX = 200;
export const HERO_INTERVAL_DEFAULT = 6;
export const HERO_INTERVAL_MIN = 3;
export const HERO_INTERVAL_MAX = 20;

/** The saved slides without blank or malformed entries. Takes the array or its JSON. */
export function parseHeroSlides(value: unknown): HeroSlide[] {
  let list = value;
  if (typeof list === "string") {
    try {
      list = JSON.parse(list);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];

  const slides: HeroSlide[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const { imageId, alt } = item as Record<string, unknown>;
    const id = typeof imageId === "string" ? imageId.trim() : "";
    if (!id) continue;
    slides.push({ imageId: id, alt: typeof alt === "string" ? alt.trim().slice(0, HERO_ALT_MAX) : "" });
    if (slides.length === HERO_SLIDES_MAX) break;
  }
  return slides;
}

/**
 * The photos the hero shows: the saved slides or, for content saved before
 * the carousel existed, the one hero image.
 */
export function resolveHeroSlides(slides: unknown, fallbackImage?: string | null): HeroSlide[] {
  const saved = parseHeroSlides(slides);
  if (saved.length > 0) return saved;
  const image = typeof fallbackImage === "string" ? fallbackImage.trim() : "";
  return image ? [{ imageId: image, alt: "" }] : [];
}

/** Seconds each photo shows: long enough to take in, short enough to see it move. */
export function heroInterval(value: unknown): number {
  const seconds = typeof value === "string" ? (value.trim() ? Number(value) : NaN) : value;
  if (typeof seconds !== "number" || !Number.isFinite(seconds)) return HERO_INTERVAL_DEFAULT;
  return Math.min(HERO_INTERVAL_MAX, Math.max(HERO_INTERVAL_MIN, Math.round(seconds)));
}
