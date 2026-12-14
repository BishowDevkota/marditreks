import { ExternalLink } from "lucide-react";
import { Reveal } from "@/components/motion";
import type { ReviewProfile } from "@/lib/review-profiles";

/** "Tripadvisor" and "Google" → "Tripadvisor and Google"; three or more get commas. */
export function profileNames(profiles: ReviewProfile[]): string {
  const names = profiles.map((profile) => profile.name);
  return names.length <= 2 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/** Links to the company's reviews on Tripadvisor, Google and the like (lib/review-profiles.ts). */
export function ReviewProfileLinks({ profiles, className = "" }: { profiles: ReviewProfile[]; className?: string }) {
  if (!profiles.length) return null;
  return (
    <ul className={`flex flex-wrap gap-3 ${className}`}>
      {profiles.map((profile) => (
        <li key={profile.href}>
          <a
            href={profile.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold text-secondary transition-colors hover:border-primary/40 hover:text-primary"
          >
            Our reviews on {profile.name}
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * The home page's reviews band while no guest has reviewed a trip on the site:
 * where to read what travellers say instead. Nothing is quoted or scored here —
 * the ratings belong to those sites, so only links are shown.
 */
export function ReviewProfilesSection({ profiles, heading }: { profiles: ReviewProfile[]; heading?: string | null }) {
  if (!profiles.length) return null;
  return (
    <section className="bg-background py-12 sm:py-16" aria-labelledby="reviews-heading">
      <Reveal className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
        <h2 id="reviews-heading" className="text-3xl font-bold text-foreground sm:text-4xl">
          {heading || "What Our Trekkers Say"}
        </h2>
        <p className="mt-3 text-base text-text-muted">
          Read what travellers say about trekking with Mardi Treks on {profileNames(profiles)}.
        </p>
        <ReviewProfileLinks profiles={profiles} className="mt-8 justify-center" />
      </Reveal>
    </section>
  );
}
