"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { stagger } from "framer-motion";
import * as m from "framer-motion/m";
import { EASE_OUT } from "@/components/motion/presets";

/** A trek entry that can appear inside the mega menu. */
export interface MegaMenuTrek {
  id: string;
  title: string;
  slug: string;
}

interface HeaderMegaMenuProps {
  /** Nav label of the parent item, e.g. "Treks". */
  label: string;
  /** Category href, e.g. "/treks". Used to build trek links. */
  href: string;
  /** The category's treks chosen for the menu, in the admin's order. */
  treks: MegaMenuTrek[];
  /** Called when the user clicks a link to navigate (closes the menu). */
  onNavigate: () => void;
  /** Called when Escape is pressed inside the menu (closes + returns focus). */
  onEscape: () => void;
  /** Current pathname, for active-state styling. */
  pathname: string;
  /** Hover handlers forwarded from the header (keep the menu open). */
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  /** Horizontal placement (px, relative to the header root). */
  left: number;
  /** Panel width (px). */
  width: number;
}

/**
 * Dropdown shown beneath the header on hover: the category's treks, one per
 * line, with a link to the whole category. The panel is absolutely positioned
 * below the sticky header, under the item that opened it.
 */
export function HeaderMegaMenu({
  label,
  href,
  treks,
  onNavigate,
  onEscape,
  pathname,
  onMouseEnter,
  onMouseLeave,
  left,
  width,
}: HeaderMegaMenuProps) {
  /** Escape closes the menu; the arrow keys step through its links. */
  function onLinkKeyDown(e: React.KeyboardEvent<HTMLElement>) {
    if (e.key === "Escape") onEscape();
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const links = Array.from(
        e.currentTarget.closest("[data-mega-panel]")?.querySelectorAll<HTMLElement>("[data-trek-link]") ?? []
      );
      const i = links.indexOf(e.currentTarget);
      links[i + (e.key === "ArrowDown" ? 1 : -1)]?.focus();
    }
  }

  return (
    <m.div
      data-mega-panel="true"
      role="menu"
      aria-label={`${label} submenu`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onFocusCapture={onMouseEnter}
      style={{ left, width, originY: 0 }}
      // left/width follow the header as it collapses; Motion owns the rest.
      className="absolute top-full z-40 transition-[left,width] duration-200 ease-out"
      initial={{ opacity: 0, y: -8, scaleY: 0.97 }}
      animate={{ opacity: 1, y: 0, scaleY: 1, transition: { duration: 0.24, ease: EASE_OUT } }}
      exit={{ opacity: 0, y: -6, transition: { duration: 0.16, ease: "easeIn" } }}
    >
      {/* Flush against the header (no top border / gap) — the header's own
          bottom border acts as the divider. */}
      <div className="overflow-hidden rounded-b-2xl border border-t-0 border-border bg-surface shadow-lg shadow-black/10">
        <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
          <div className="h-1 w-4 rounded-full bg-primary" aria-hidden="true" />
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground">{label}</p>
          <span className="ml-auto rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
            {treks.length} {treks.length === 1 ? "trip" : "trips"}
          </span>
        </div>

        <div className="max-h-[calc(100vh-220px)] overflow-y-auto overscroll-contain p-2">
          <m.div
            className="flex flex-col gap-0.5"
            initial="hidden"
            animate="visible"
            variants={{
              hidden: {},
              visible: { transition: { delayChildren: stagger(0.025) } },
            }}
          >
            {treks.map((trek) => {
              const trekHref = `/${href.replace(/^\//, "")}/${trek.slug}`;
              const isTrekActive = pathname === trekHref;
              return (
                <m.div
                  key={trek.id}
                  variants={{
                    hidden: { opacity: 0, y: 6 },
                    visible: { opacity: 1, y: 0, transition: { duration: 0.22, ease: EASE_OUT } },
                  }}
                >
                  <Link
                    href={trekHref}
                    role="menuitem"
                    data-trek-link="true"
                    onClick={onNavigate}
                    onKeyDown={onLinkKeyDown}
                    className={`group/trek relative flex items-center gap-2 rounded-lg px-2.5 py-2 transition-all duration-300 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                      isTrekActive ? "bg-primary/10" : ""
                    }`}
                  >
                    <span
                      className={`absolute left-0 w-1 rounded-r-full bg-primary transition-all duration-300 group-hover/trek:h-1/3 ${
                        isTrekActive ? "h-1/2" : "h-0"
                      }`}
                      aria-hidden="true"
                    />
                    <span
                      className={`min-w-0 line-clamp-2 text-sm leading-snug transition-all duration-300 group-hover/trek:translate-x-0.5 group-hover/trek:font-medium group-hover/trek:text-foreground ${
                        isTrekActive ? "font-semibold text-foreground" : "font-medium text-text-muted"
                      }`}
                    >
                      {trek.title}
                    </span>
                    <ArrowRight
                      className="ml-auto h-3.5 w-3.5 shrink-0 -translate-x-1 text-primary opacity-0 transition-all duration-200 group-hover/trek:translate-x-0 group-hover/trek:opacity-100"
                      aria-hidden="true"
                    />
                  </Link>
                </m.div>
              );
            })}
          </m.div>
        </div>

        <div className="border-t border-border/80 px-3 py-2.5">
          <Link
            href={href}
            role="menuitem"
            data-trek-link="true"
            onClick={onNavigate}
            onKeyDown={onLinkKeyDown}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-[12.5px] font-semibold text-white shadow-sm transition-all duration-200 hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2"
          >
            View all {label}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </m.div>
  );
}
