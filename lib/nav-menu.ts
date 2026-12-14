import { prisma } from "@/lib/prisma";
import { CACHE_TTL, cacheKeys, getCachedOrFetch } from "@/lib/redis";

/** A trip listed in a category's dropdown. */
export type NavMenuTrek = { id: string; title: string; slug: string };

/** Every dropdown of the main menu: its trips by category slug, in the admin's order. */
export type NavMenu = Record<string, NavMenuTrek[]>;

/** The published categories: the main menu's first items. Shared with the root layout. */
export function getNavCategories() {
  return getCachedOrFetch(
    cacheKeys.categories,
    () => prisma.category.findMany({
      where: { status: "published" },
      orderBy: { sort: "asc" },
      select: { id: true, name: true, slug: true, icon: true },
    }),
    CACHE_TTL.YEARLY
  );
}

/** The settings behind the site chrome. Shared with the root layout, so both cache one shape. */
export function getChromeSettings() {
  return getCachedOrFetch(
    cacheKeys.siteSettings,
    () => prisma.siteSetting.findUnique({
      where: { id: "site-settings" },
      select: {
        siteName: true,
        tagline: true,
        logo: true,
        description: true,
        email: true,
        phone: true,
        address: true,
        socialLinks: true,
        navigation: true,
        categoryDropdownTreks: true,
        topBarContent: true,
      },
    }),
    CACHE_TTL.YEARLY
  );
}

/** The trips picked for each dropdown in the admin: { categorySlug: [trekId, ...] }. */
export function parseDropdownTreks(json: string | null | undefined): Record<string, string[]> {
  try {
    const parsed: unknown = JSON.parse(json || "{}");
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed).filter((entry): entry is [string, string[]] => Array.isArray(entry[1]))
    );
  } catch {
    return {};
  }
}

/** Each category's chosen trips, in the order they were chosen in the admin. */
export function buildNavMenu(
  categories: { slug: string }[],
  chosen: Record<string, string[]>,
  treks: NavMenuTrek[]
): NavMenu {
  const byId = new Map(treks.map((trek) => [trek.id, trek]));
  const menu: NavMenu = {};
  for (const category of categories) {
    const list = (chosen[category.slug] ?? []).flatMap((id) => {
      const trek = byId.get(id);
      return trek ? [{ id: trek.id, title: trek.title, slug: trek.slug }] : [];
    });
    if (list.length > 0) menu[category.slug] = list;
  }
  return menu;
}

export async function getNavMenu(): Promise<NavMenu> {
  const [categories, settings] = await Promise.all([getNavCategories(), getChromeSettings()]);
  const chosen = parseDropdownTreks(settings?.categoryDropdownTreks);
  const ids = Object.values(chosen).flat();
  if (ids.length === 0) return {};
  const treks = await getCachedOrFetch(
    cacheKeys.dropdownTreks,
    () => prisma.trek.findMany({
      where: { id: { in: ids }, status: "published" },
      select: { id: true, title: true, slug: true },
    }),
    CACHE_TTL.YEARLY
  );
  return buildNavMenu(categories, chosen, treks);
}
