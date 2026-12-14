import Link from "next/link";
import { SearchBar } from "@/components/search/SearchBar";
import { seoImageUrl } from "@/lib/seo";
import { HeroPhoto } from "@/components/layout/HeroPhoto";
import { KenBurns, Stagger, StaggerItem } from "@/components/motion";

interface Trek {
  title: string;
  slug: string;
  difficulty: string;
  duration: number;
  category?: { slug: string } | null;
}

interface PageHeroProps {
  heading: string;
  description?: string | null;
  backgroundImage?: string | null;
  treks?: Trek[];
  breadcrumbLabel?: string;
  /** Limit the search bar's article suggestions to this author. */
  searchAuthorSlug?: string;
  searchPlaceholder?: string;
}

export function PageHero({
  heading,
  description,
  backgroundImage,
  treks,
  breadcrumbLabel,
  searchAuthorSlug,
  searchPlaceholder,
}: PageHeroProps) {
  const overlayStyle = {
    background: `
      linear-gradient(180deg, rgba(15,12,8,0.02) 0%, rgba(12,10,7,0.15) 25%, rgba(12,10,7,0.55) 55%, rgba(12,10,7,0.88) 100%),
      linear-gradient(90deg, rgba(12,10,7,0.45) 0%, rgba(12,10,7,0) 55%)
    `,
  };

  return (
    <section className="relative isolate flex min-h-[clamp(520px,82vh,860px)] flex-col overflow-hidden">
      {/* Background image or gradient fallback */}
      {backgroundImage ? (
        <KenBurns>
          <HeroPhoto
            src={seoImageUrl(backgroundImage) || ""}
            publicId={backgroundImage}
            alt={`${heading} — Mardi Treks`}
          />
        </KenBurns>
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-secondary-dark via-primary-dark/20 to-gray-900" />
      )}

      {/* Overlay */}
      <div className="absolute inset-0 z-[1]" style={overlayStyle} />

      {/* Content */}
      <div className="relative z-10 mt-auto w-full">
        <div className="mx-auto max-w-7xl px-3 sm:px-4 lg:px-6 pb-[clamp(48px,7vw,84px)]">
          <Stagger className="max-w-[660px]">
            <StaggerItem as="h1" className="mb-5 text-[clamp(38px,5.6vw,68px)] font-bold leading-[1.04] tracking-tight text-white">
              {heading}
            </StaggerItem>
            {description && (
              <StaggerItem as="p" className="mb-7 text-[clamp(15px,1.6vw,17px)] leading-relaxed text-white/80">
                {description}
              </StaggerItem>
            )}
            <StaggerItem as="nav" aria-label="Breadcrumb" className="mb-3 flex items-center gap-2 text-sm text-white/55">
              <Link href="/" className="transition-colors hover:text-white">
                Home
              </Link>
              <span className="text-white/30">/</span>
              <span className="truncate text-white/85">{breadcrumbLabel || heading}</span>
            </StaggerItem>
            <StaggerItem className="relative z-10">
              <SearchBar treks={treks} authorSlug={searchAuthorSlug} placeholder={searchPlaceholder} />
            </StaggerItem>
          </Stagger>
        </div>
      </div>
    </section>
  );
}
