import { ArrowRight } from "lucide-react";
import { SearchBar } from "@/components/search/SearchBar";
import { HeroPhoto } from "@/components/layout/HeroPhoto";
import { KenBurns, MotionLink, Stagger, StaggerItem } from "@/components/motion";
import { HeroPhotoCarousel } from "@/components/home/HeroPhotoCarousel";
import { HERO_INTERVAL_DEFAULT, type HeroSlide } from "@/lib/hero-slides";
import { seoImageUrl } from "@/lib/seo";

interface HeroCta {
  label: string;
  href: string;
}

interface GreenCompassHeroProps {
  title?: string;
  titleHighlight?: string;
  /** Supporting line under the headline. Empty hides it. */
  description?: string;
  /** Primary CTA button (name + link) shown under the headline. */
  primaryCta?: HeroCta;
  /** Secondary CTA button (name + link) shown under the headline. */
  secondaryCta?: HeroCta;
  /**
   * The hero photos from Admin -> Page Manager -> Home (Cloudinary public IDs
   * or full URLs), in order. Two or more crossfade as a carousel; one is a
   * still photo; without any, the hero shows the still of the globe.
   */
  slides?: HeroSlide[];
  /** Seconds each photo shows in the carousel. */
  interval?: number;
}

/**
 * The still of the globe, in the place CSS gives it (.globe-box in
 * globals.css). On phones the size asked for is well under the size shown: it
 * is the largest thing on the first screen, so it has to arrive fast.
 */
const STILL_WIDTHS = [480, 640, 960, 1280];
const STILL_SIZES =
  "(min-width: 40rem) and (min-aspect-ratio: 4/5) min(100vh, 57.5vw), (min-width: 40rem) min(100vh - 25rem, 115vw), 37vh";
const stillSrcSet = (format: string) =>
  STILL_WIDTHS.map((width) => `/images/home/globe-${width}.${format} ${width}w`).join(", ");

/** Darkens the photo where the copy sits (left, and the foot on phones). */
const PHOTO_OVERLAY = {
  background: `
    linear-gradient(180deg, rgba(12,10,7,0.10) 0%, rgba(12,10,7,0.25) 45%, rgba(12,10,7,0.80) 100%),
    linear-gradient(90deg, rgba(12,10,7,0.65) 0%, rgba(12,10,7,0.15) 60%, rgba(12,10,7,0) 100%)
  `,
};

export function GreenCompassHero({
  title,
  titleHighlight,
  description,
  primaryCta = { label: "Start exploring", href: "/search" },
  secondaryCta = { label: "View field notes", href: "/blog" },
  slides = [],
  interval = HERO_INTERVAL_DEFAULT,
}: GreenCompassHeroProps) {
  const heroTitle = title || "Trek Nepal with";
  const heroHighlight = titleHighlight || "Mardi Treks";
  const heroAlt = `${heroTitle} ${heroHighlight}`;
  const photos = slides.flatMap((slide) => {
    // Not seoImageUrl's default 1200×630 share crop: this fills the whole screen.
    const src = seoImageUrl(slide.imageId, "c_limit,w_2400,q_auto,f_auto");
    return src ? [{ src, publicId: slide.imageId, alt: slide.alt || heroAlt }] : [];
  });
  const onPhoto = photos.length > 0;

  return (
    // The first screen below the sticky header (--header-h in globals.css).
    <section
      className={`relative isolate h-[calc(100dvh-var(--header-h))] min-h-[480px] w-full overflow-hidden ${
        onPhoto ? "bg-secondary-dark text-white" : "bg-background text-foreground"
      }`}
    >
      {onPhoto ? (
        <>
          {photos.length > 1 ? (
            <HeroPhotoCarousel
              interval={interval}
              slides={photos.map((photo, i) => (
                <HeroPhoto
                  key={`${i}-${photo.publicId}`}
                  src={photo.src}
                  publicId={photo.publicId}
                  alt={photo.alt}
                  fetchPriority={i === 0 ? "high" : "low"}
                />
              ))}
            />
          ) : (
            <KenBurns>
              <HeroPhoto src={photos[0].src} publicId={photos[0].publicId} alt={photos[0].alt} />
            </KenBurns>
          )}
          <div className="absolute inset-0 z-[1]" style={PHOTO_OVERLAY} aria-hidden="true" />
        </>
      ) : (
        <div className="pointer-events-none absolute inset-0 [container-type:size]" aria-hidden="true">
          <div className="globe-box overflow-hidden">
            <picture>
              <source type="image/avif" srcSet={stillSrcSet("avif")} sizes={STILL_SIZES} />
              <img
                src="/images/home/globe-960.webp"
                srcSet={stillSrcSet("webp")}
                sizes={STILL_SIZES}
                alt=""
                width={960}
                height={960}
                fetchPriority="high"
                className="absolute left-1/2 top-0 h-full w-auto max-w-none -translate-x-1/2"
              />
            </picture>
          </div>
        </div>
      )}

      {/* Film-grain noise veil */}
      <div className="noise-veil" aria-hidden="true" />

      {/* ── Copy — the headline and the trek search that is this page's main
             action. Side by side it holds the left half; stacked it sits at the
             foot of the hero, and with the carousel, clear of its controls at
             the bottom centre. ── */}
      <div
        className={`relative z-20 mx-auto flex min-h-full w-full max-w-[1400px] flex-col justify-end px-5 sm:px-8 lg:px-14 split:justify-center split:pb-0 ${
          photos.length > 1 ? "pb-20 sm:pb-22" : "pb-8 sm:pb-12"
        }`}
      >
        <Stagger className="relative w-full max-w-xl split:max-w-[50%]">
          {/* Headline — sized to the viewport so the highlight (an unbreakable
              inline-block) always fits its column on one line. */}
          <StaggerItem
            as="h1"
            className={`relative font-display text-[min(2.6rem,9.4vw)] leading-[1.05] tracking-[-0.02em] sm:text-6xl split:text-[min(4.25rem,4.8vw)] ${
              onPhoto ? "text-white" : "text-foreground"
            }`}
          >
            {heroTitle}{" "}
            <em className={`relative inline-block font-serif font-medium italic ${onPhoto ? "text-primary-light" : "text-primary"}`}>
              {heroHighlight}
              {/* Hand-drawn trail under the highlight, wiped in once the page is
                  live. A clip, not pathLength: the dash maths behind pathLength
                  breaks up under a non-scaling stroke once the highlight is wide. */}
              <svg
                viewBox="0 0 100 12"
                preserveAspectRatio="none"
                className={`arrives pointer-events-none absolute -bottom-1 left-0 h-2.5 w-full animate-[unfold_1.1s_cubic-bezier(0.22,1,0.36,1)_0.7s_backwards] sm:-bottom-2 sm:h-3.5 ${
                  onPhoto ? "text-primary-light/60" : "text-primary/45"
                }`}
                aria-hidden="true"
              >
                <path
                  d="M2 8 C 22 3, 48 2.5, 70 5 S 92 8, 98 4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </em>
          </StaggerItem>

          {/* Supporting line — from sm up; on phones it would crowd the search */}
          {description?.trim() && (
            <StaggerItem
              as="p"
              className={`relative mt-6 hidden max-w-lg text-lg leading-relaxed sm:block ${onPhoto ? "text-white/80" : "text-text-muted"}`}
            >
              {description}
            </StaggerItem>
          )}

          {/* Search — the same autocomplete bar the category and trek pages use */}
          <StaggerItem className="relative z-10 mt-6 w-full max-w-md text-foreground sm:mt-8">
            <SearchBar />
          </StaggerItem>

          {/* CTA row — dynamic buttons (name + link). Quieter than the search,
              which is this hero's primary action. */}
          <StaggerItem className="relative mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 sm:mt-7">
            <MotionLink
              lift={0}
              href={primaryCta.href || "/search"}
              className={`group inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 transition-colors sm:text-base ${
                onPhoto ? "text-white hover:text-primary-light" : "text-foreground hover:text-primary"
              }`}
            >
              {primaryCta.label || "Start exploring"}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </MotionLink>
            <MotionLink
              lift={0}
              href={secondaryCta.href || "/blog"}
              className={`group inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 transition-colors sm:text-base ${
                onPhoto ? "text-white/75 hover:text-primary-light" : "text-text-muted hover:text-primary"
              }`}
            >
              {secondaryCta.label || "View field notes"}
              <span className="transition-transform group-hover:translate-x-0.5" aria-hidden>
                →
              </span>
            </MotionLink>
          </StaggerItem>
        </Stagger>
      </div>
    </section>
  );
}
