/**
 * Real content for the live site, 13 December 2026.
 *
 *   · hero          the two placeholder slides (an AI-made "NEPAL" island and
 *                   another company's logo) give way to five photographs of the
 *                   Mardi Himal Trek from Wikimedia Commons, uploaded to
 *                   mardi-treks/home-hero/. Only the slides are set; saving
 *                   the hero in Admin → Page Manager copies the first slide
 *                   into the share image (heroImage) and hero.backgroundImage.
 *   · stats         template numbers (2,500+ trekkers, 500+ reviews, 8+ years,
 *                   15+ guides, 18+ packages) become facts the site itself
 *                   bears out: four itineraries, 3 to 9 days, Base Camp at
 *                   4,500 m, and the senior guide's 20+ years.
 *   · why us/about  claims nothing on the site supports (first-aid
 *                   certification, school support, carbon offsets, climbing
 *                   and cultural tours) are rewritten around what the company
 *                   does: the Mardi Himal Trek from Pokhara.
 *   · footer        the TripAdvisor Travellers' Choice badges are removed.
 *   · settings      the placeholder phone (+977-1-4XXXXXX) becomes the number
 *                   the footer and contact page already use; the tagline loses
 *                   "Premier".
 *   · bios          "Mardi Himal Treks" → "Mardi Treks", the company's name.
 *
 * Team members are left as they are. Every value it changes is saved to
 * scripts/.backups/ first; --restore puts them back.
 *
 *   npx tsx scripts/apply-real-content-2026-12-13.mts              # dry run
 *   npx tsx scripts/apply-real-content-2026-12-13.mts --apply
 *   npx tsx scripts/apply-real-content-2026-12-13.mts --restore scripts/.backups/real-content-2026-12-13-<stamp>.json
 *
 * Afterwards: npm run cache:refresh -- --revalidate-url https://marditreks.com
 */
import "dotenv/config";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "@/lib/prisma";
import { parseHeroSlides, type HeroSlide } from "@/lib/hero-slides";

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const RESTORE = args.includes("--restore") ? args[args.indexOf("--restore") + 1] : undefined;
const BACKUP_DIR = fileURLToPath(new URL("./.backups/", import.meta.url));

const SLIDES: HeroSlide[] = parseHeroSlides([
  {
    imageId: "mardi-treks/home-hero/machhapuchhre-sunset-from-high-camp",
    alt: "Machhapuchhre glowing at sunset, seen from High Camp on the Mardi Himal Trek",
  },
  {
    imageId: "mardi-treks/home-hero/ridge-trail-to-machhapuchhre",
    alt: "Trekkers on the Mardi Himal ridge trail with Machhapuchhre ahead",
  },
  {
    imageId: "mardi-treks/home-hero/trekkers-below-annapurna-south",
    alt: "Trekkers on the Mardi Himal Trek below Annapurna South",
  },
  {
    imageId: "mardi-treks/home-hero/high-camp-below-machhapuchhre",
    alt: "The lodges of Mardi Himal High Camp beneath Machhapuchhre",
  },
  {
    imageId: "mardi-treks/home-hero/snow-ridge-mardi-himal-base-camp",
    alt: "Footprints in the snow on the ridge to Mardi Himal Base Camp, below Machhapuchhre",
  },
]);

/** Facts the site bears out: its four trips, their lengths and height, and the senior guide's bio. */
const ABOUT_STATS = [
  { icon: "Award", label: "Years Guiding (Senior Guide)", value: "20+" },
  { icon: "Mountain", label: "Mardi Himal Itineraries", value: "4" },
  { icon: "TrendingUp", label: "Base Camp Altitude", value: "4,500 m" },
  { icon: "MapPin", label: "Days on the Trail", value: "3–9" },
];
const SECTION_STATS = [
  { icon: "Mountain", value: "4", label: "Mardi Himal Itineraries" },
  { icon: "Award", value: "20+", label: "Years Guiding (Senior Guide)" },
  { icon: "Map", value: "4,500 m", label: "Base Camp Altitude" },
  { icon: "Star", value: "3–9", label: "Days on the Trail" },
];

const WHY_ITEMS = [
  {
    icon: "Shield",
    title: "Experienced Guides",
    description: "Our senior guides include Bhakti Ram Devkota, who has led treks in the Nepal Himalaya for more than 20 years.",
  },
  {
    icon: "Mountain",
    title: "Mardi Himal Specialists",
    description: "We run one trail and know it well: four itineraries, from a 3-day trip out of Pokhara to a 9-day trek to Base Camp.",
  },
  {
    icon: "Heart",
    title: "Local Team",
    description: "We are based in Lakeside, Pokhara, and trek with local guides and porters, staying in the family-run tea houses along the trail.",
  },
  {
    icon: "Leaf",
    title: "Responsible Trekking",
    description: "We follow Leave No Trace on the trail. The Annapurna Conservation Area permit every trekker buys pays for the area's upkeep.",
  },
];

const ABOUT_HEADING = "Mardi Himal Specialists in Pokhara";
const ABOUT_CONTENT = [
  {
    title: "Who We Are",
    description:
      "Mardi Treks is a trekking company in Lakeside, Pokhara, founded in 2026. We guide one route, the Mardi Himal Trek, which climbs from the forests above Pokhara along a grassy ridge to Mardi Himal Base Camp at 4,500 m, beneath Machhapuchhre.",
  },
  {
    title: "What Makes Us Different",
    description:
      "Because we only run Mardi Himal, we know its tea houses, viewpoints and side trails well. One of our senior guides, Bhakti Ram Devkota, has more than 20 years of guiding in the Nepal Himalaya.",
  },
];

const PHONE = "+977 9864379436";
const TAGLINE = "Mardi Himal Trekking Specialists in Pokhara";
const OLD_NAME = /\bMardi Himal Treks\b/g;
const HAS_OLD_NAME = /\bMardi Himal Treks\b/;
/** TripAdvisor's Travellers' Choice: the named logo, and the unnamed 2026 badge beside it. */
const TRIPADVISOR_BADGE = "footer/recognitions/morboxa3guoppotec4mk";
const isAward = (b: { name?: string; src?: string }) => /traveler choice award/i.test(b?.name ?? "") || b?.src === TRIPADVISOR_BADGE;

type Backup = {
  siteSetting: { pageContent: string | null; phone: string | null; tagline: string | null };
  homePageSettings: Record<string, unknown> | null;
  teamBios: Array<{ id: string; bio: string | null }>;
  authorBios: Array<{ id: string; bio: string | null }>;
};

async function restore(file: string) {
  const b = JSON.parse(readFileSync(file, "utf8")) as Backup;
  await prisma.siteSetting.update({ where: { id: "site-settings" }, data: b.siteSetting });
  if (b.homePageSettings) await prisma.homePageSettings.update({ where: { id: "home-settings" }, data: b.homePageSettings });
  for (const t of b.teamBios) await prisma.teamMember.update({ where: { id: t.id }, data: { bio: t.bio ?? "" } });
  for (const a of b.authorBios) await prisma.author.update({ where: { id: a.id }, data: { bio: a.bio } });
  console.log(`Restored from ${file}.\nNext: npm run cache:refresh -- --revalidate-url https://marditreks.com`);
}

async function main() {
  if (RESTORE) return restore(RESTORE);
  if (SLIDES.length !== 5) throw new Error("expected five hero slides");

  const settings = await prisma.siteSetting.findUnique({
    where: { id: "site-settings" },
    select: { pageContent: true, phone: true, tagline: true },
  });
  if (!settings?.pageContent) throw new Error("no site settings");
  const home = await prisma.homePageSettings.findUnique({
    where: { id: "home-settings" },
    select: { whyChooseUsItems: true, homeAboutHeading: true, homeAboutContent: true },
  });
  const team = await prisma.teamMember.findMany({ select: { id: true, name: true, bio: true } });
  const authors = await prisma.author.findMany({ select: { id: true, name: true, bio: true } });

  const pc = JSON.parse(settings.pageContent);
  const before = JSON.stringify(pc);
  pc.home.hero = { ...pc.home.hero, slides: SLIDES };
  pc.home.sections = { ...pc.home.sections, statsItems: SECTION_STATS };
  pc.home.aboutUs = { ...pc.home.aboutUs, heading: ABOUT_HEADING, stats: ABOUT_STATS, content: ABOUT_CONTENT };
  pc.home.whyChooseUs = { ...pc.home.whyChooseUs, items: WHY_ITEMS };
  const awards = (pc.footer?.recognitions ?? []).filter(isAward).length;
  if (pc.footer?.recognitions) pc.footer.recognitions = pc.footer.recognitions.filter((b: { name?: string; src?: string }) => !isAward(b));
  for (const m of pc.about?.team?.members ?? []) if (typeof m.bio === "string") m.bio = m.bio.replace(OLD_NAME, "Mardi Treks");
  const now = new Date().toISOString();
  pc.home.contentUpdatedAt = now;
  if (pc.footer) pc.footer.contentUpdatedAt = now;
  if (pc.about) pc.about.contentUpdatedAt = now;

  const homeUpdate = {
    whyChooseUsItems: JSON.stringify(WHY_ITEMS),
    homeAboutHeading: ABOUT_HEADING,
    homeAboutContent: JSON.stringify(ABOUT_CONTENT),
  };
  const teamChanges = team.filter((t) => t.bio && HAS_OLD_NAME.test(t.bio));
  const authorChanges = authors.filter((a) => a.bio && HAS_OLD_NAME.test(a.bio));

  console.log(APPLY ? "APPLYING" : "DRY RUN (pass --apply to write)");
  console.log(`hero: ${pc.home.hero.slides.length} slides; first ${SLIDES[0].imageId} (was ${JSON.parse(before).home.hero.slides?.map((s: HeroSlide) => s.imageId).join(", ")})`);
  console.log(`about stats: ${ABOUT_STATS.map((s) => `${s.value} ${s.label}`).join(" | ")}`);
  console.log(`why us: ${WHY_ITEMS.map((i) => i.title).join(", ")}`);
  console.log(`about heading: "${ABOUT_HEADING}"`);
  console.log(`footer awards removed: ${awards}`);
  console.log(`phone: ${settings.phone} → ${PHONE}; tagline: ${settings.tagline} → ${TAGLINE}`);
  console.log(`bios renamed: team ${teamChanges.map((t) => t.name).join(", ") || "none"}; authors ${authorChanges.map((a) => a.name).join(", ") || "none"}`);
  if (!APPLY) return;

  const backup: Backup = {
    siteSetting: { pageContent: settings.pageContent, phone: settings.phone, tagline: settings.tagline },
    homePageSettings: home ? { ...home } : null,
    teamBios: teamChanges.map((t) => ({ id: t.id, bio: t.bio })),
    authorBios: authorChanges.map((a) => ({ id: a.id, bio: a.bio })),
  };
  mkdirSync(BACKUP_DIR, { recursive: true });
  const file = join(BACKUP_DIR, `real-content-2026-12-13-${now.replace(/[:.]/g, "-")}.json`);
  writeFileSync(file, JSON.stringify(backup));
  console.log(`Backup: ${file}`);

  await prisma.$transaction([
    prisma.siteSetting.update({
      where: { id: "site-settings" },
      data: { pageContent: JSON.stringify(pc), phone: PHONE, tagline: TAGLINE },
    }),
    prisma.homePageSettings.update({ where: { id: "home-settings" }, data: homeUpdate }),
    ...teamChanges.map((t) => prisma.teamMember.update({ where: { id: t.id }, data: { bio: t.bio!.replace(OLD_NAME, "Mardi Treks") } })),
    ...authorChanges.map((a) => prisma.author.update({ where: { id: a.id }, data: { bio: a.bio!.replace(OLD_NAME, "Mardi Treks") } })),
  ]);
  console.log(
    `Done.\nNext: npm run cache:refresh -- --revalidate-url https://marditreks.com\n` +
      `Undo: npx tsx scripts/apply-real-content-2026-12-13.mts --restore ${file}`
  );
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
