"use client";

import { Plus } from "lucide-react";
import { Disclosure, Reveal } from "@/components/motion";

interface FAQItem {
  question: string;
  answer: string;
}

interface FAQAccordionProps {
  items: FAQItem[];
  heading?: string | null;
  description?: string | null;
  /**
   * Unique id prefix for the section, used for the heading ID and schema.
   * This allows multiple FAQAccordion instances on the same page.
   * @default "faq"
   */
  id?: string;
  /**
   * Extra classes for the section element. When provided, replaces the default
   * vertical padding (so callers can match their page's section spacing).
   */
  className?: string;
  /**
   * When true, wraps content in a centered max-w-7xl container (matching
   * standalone homepage sections). Set to false when rendering inside an
   * already-width-constrained layout (e.g. the trek detail page) so the
   * section spans the same width as its sibling sections.
   * @default true
   */
  contained?: boolean;
  /**
   * Text scale. "lg" matches long-form article text (blog posts); the
   * default suits the compact sections of the trek detail page.
   * @default "base"
   */
  size?: "base" | "lg";
}

/** One question; the open/close mechanics live in Disclosure. */
function FAQRow({ item, index, large }: { item: FAQItem; index: number; large: boolean }) {
  return (
    <Disclosure
      defaultOpen={index === 0}
      // In the admin PDF export (lib/page-pdf.ts) each question is plain text: no card, marker or toggle.
      className="group relative rounded-2xl border border-border bg-surface transition-colors data-[state=open]:border-primary/30 pdf:rounded-none pdf:border-0! pdf:bg-transparent!"
      summaryClassName="flex cursor-pointer list-none items-start gap-4 rounded-2xl px-4 py-4 marker:content-none [&::-webkit-details-marker]:hidden pdf:px-0! pdf:pt-2! pdf:pb-1!"
      summary={(expanded) => (
        <>
          {/* Question number marker — swaps to a dot while open */}
          <span
            data-pdf-hide=""
            className="relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full border text-sm font-bold tabular-nums"
            style={{
              backgroundColor: "var(--color-surface)",
              borderColor: "var(--color-border)",
              color: "var(--color-text-muted)",
            }}
          >
            <span
              className={`col-start-1 row-start-1 transition-[opacity,transform] duration-200 ${
                expanded ? "-translate-y-1.5 opacity-0" : ""
              }`}
              aria-hidden={expanded || undefined}
            >
              {index + 1}
            </span>
            <span
              className={`col-start-1 row-start-1 block h-2.5 w-2.5 rounded-full transition-transform duration-200 ${
                expanded ? "scale-100" : "scale-0"
              }`}
              style={{ backgroundColor: "var(--color-primary)" }}
            />
          </span>

          <div className="min-w-0 flex-1 pt-1.5">
            <div className="flex items-center justify-between gap-3">
              <h3
                className={large ? "text-base font-semibold sm:text-lg" : "text-sm font-semibold"}
                style={{ color: "var(--color-foreground)" }}
              >
                {item.question}
              </h3>
              <span
                data-pdf-hide=""
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-transform duration-200 ${
                  expanded ? "rotate-45" : ""
                }`}
                style={{ backgroundColor: "var(--color-surface-alt)" }}
              >
                <Plus
                  className="h-3.5 w-3.5"
                  style={{ color: "var(--color-primary)" }}
                />
              </span>
            </div>
          </div>
        </>
      )}
    >
      <div
        className="ml-14 mr-4 mb-5 border-t pt-4 pdf:mx-0! pdf:border-t-0! pdf:pt-1!"
        style={{ borderColor: "var(--color-border)" }}
      >
        <p
          className={large ? "text-base leading-relaxed sm:text-lg" : "text-sm leading-relaxed"}
          style={{ color: "var(--color-text)" }}
        >
          {item.answer}
        </p>
      </div>
    </Disclosure>
  );
}

export function FAQAccordion({
  items,
  heading,
  description,
  id = "faq",
  className,
  contained = true,
  size = "base",
}: FAQAccordionProps) {
  if (!items || items.length === 0) return null;

  const resolvedHeading = heading || "Frequently Asked Questions";
  const resolvedDescription = description || undefined;
  const large = size === "lg";

  return (
    <section id={id} className={`bg-background pdf:bg-transparent ${className || "py-16 sm:py-20"}`}>
      <div className={contained ? "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" : "w-full"}>
        {resolvedHeading && (
          <Reveal
            as="h2"
            id={`${id}-heading`}
            className={large ? "mb-2 text-2xl font-bold sm:text-3xl" : "mb-2 text-2xl font-bold"}
            style={{ color: "var(--color-secondary)" }}
          >
            {resolvedHeading}
          </Reveal>
        )}
        {resolvedDescription && (
          <Reveal
            as="p"
            delay={0.06}
            className={large ? "mb-8 text-base" : "mb-8 text-sm"}
            style={{ color: "var(--color-text-muted)" }}
          >
            {resolvedDescription}
          </Reveal>
        )}

        <div className="space-y-3">
        {items.map((item, i) => (
          <Reveal key={i} delay={Math.min(i, 6) * 0.05}>
            <FAQRow item={item} index={i} large={large} />
          </Reveal>
        ))}
        </div>
      </div>
    </section>
  );
}
