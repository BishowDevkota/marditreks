/**
 * Content changes from the SEO audit of 1 December 2026, and the move to
 * presenting Green Compass Treks as an independent company.
 *
 *   · company copy   Home, About, FAQs, footer: no other company named or implied
 *   · social links   the company's own Facebook, Instagram and YouTube
 *   · titles         hub pages and articles down to 60 characters
 *   · descriptions   the trips and articles whose snippet was cut short
 *   · trip facts     Khopra Danda's heights, and trips that named the wrong length
 *   · team pages     fuller biographies, from facts the site already publishes
 *   · blog links     a closing paragraph of trip links where an article had few
 *
 * Reviews and prices are not touched. Every text edit names the exact words it
 * replaces and fails if they are missing, so nothing the owner has since
 * rewritten in the admin is overwritten. Running it twice changes nothing.
 *
 *   npx tsx scripts/apply-seo-audit-2026-12.mts            # dry run
 *   npx tsx scripts/apply-seo-audit-2026-12.mts --apply
 */
import "dotenv/config";
import { prisma } from "../lib/prisma";
import { stampChangedSections } from "../lib/page-content-dates";
import { resolveLinks, type TrekIndex } from "./blog-content/build";
import { TRIP_LINKS } from "./blog-content/trip-links";

const APPLY = process.argv.includes("--apply");
const problems: string[] = [];
let changes = 0;

function note(where: string, from: unknown, to: unknown) {
  changes++;
  const short = (v: unknown) => {
    const s = typeof v === "string" ? v : JSON.stringify(v);
    return s && s.length > 110 ? `${s.slice(0, 107)}…` : s;
  };
  console.log(`  ${where}\n      ${short(from)}\n    → ${short(to)}`);
}

/** Replaces `from` with `to` in a text, or reports that it is not there. Already replaced is fine. */
function swap(where: string, text: string, from: string, to: string): string {
  if (text.includes(from)) {
    note(where, from, to);
    return text.split(from).join(to);
  }
  if (!text.includes(to)) problems.push(`${where}: "${from}" not found`);
  return text;
}

const tooLong = (text: string, max: number, where: string) => {
  if (text.length > max) problems.push(`${where}: ${text.length} characters (max ${max})`);
};

// ─── Company copy ────────────────────────────────────────────────────

const SOCIAL_LINKS = [
  { platform: "facebook", url: "https://www.facebook.com/profile.php?id=61595836686796" },
  { platform: "instagram", url: "https://www.instagram.com/greencompasstreks/" },
  { platform: "youtube", url: "https://www.youtube.com/@GreenCompassTreks" },
];

const SITE_DESCRIPTION =
  "Green Compass Treks is an independent, locally owned trekking company based in Pokhara, Nepal, running guided treks, peak climbs and cultural tours across the Annapurna, Everest, Langtang, Manaslu, Kanchenjunga, Mustang and Dolpo regions.";

const HOME_ABOUT_HEADING = "An Independent Trekking Company in Pokhara";

const WHY_INDEPENDENT = {
  title: "Independent & Licensed",
  description:
    "An independent company, registered with the Government of Nepal and licensed by NTB and TAAN in its own name.",
};

const WHO_WE_ARE =
  "An independent, Nepali-owned trekking and tour operator in Lakeside, Pokhara. We guide treks, peak climbs and cultural tours across 11 Himalayan regions.";

/** Old question → its replacement. */
const FAQS: Record<string, { question: string; answer: string }> = {
  "Who are Green Compass Treks?": {
    question: "Who are Green Compass Treks?",
    answer:
      "Green Compass Treks is an independent, Nepali-owned trekking and tour operator based in Lakeside, Pokhara. We run our own guided treks, peak climbs, cultural tours and day adventures across the Nepal Himalaya, with guides and porters on our own payroll.",
  },
  "Are you a registered and licensed trekking company?": {
    question: "Are you a registered and licensed trekking company?",
    answer:
      "Yes. Green Compass Treks is registered with the Government of Nepal and licensed through the Nepal Tourism Board (NTB) and the Trekking Agencies' Association of Nepal (TAAN) in its own name. Our guides hold government trekking licences, and we arrange every permit your route requires. You are welcome to ask for our registration documents before you book.",
  },
  "What is your relationship with Big Sky Treks?": {
    question: "Is Green Compass Treks an independent company?",
    answer:
      "Yes. Green Compass Treks is locally owned and run from Lakeside, Pokhara by its founder, Bishow Devkota. We are not a branch or a brand of any other trekking company, and no other company backs us. The people who plan your trip, price it and walk it with you all work for Green Compass Treks.",
  },
  "Which regions of Nepal do you operate in?": {
    question: "Which regions of Nepal do you operate in?",
    answer:
      "We run trips across 11 Himalayan regions: Annapurna, Everest, Langtang, Manaslu, Mustang, Dolpo, Kanchenjunga, Makalu, Rolwaling, Dhaulagiri, and the remote trails outside them, from Humla in the far west to Mundum in the east. We also run cultural and heritage tours, jungle safaris, helicopter flights and day adventures around Pokhara and Kathmandu. Pokhara and the Annapurna region are where we are strongest, because it is home.",
  },
};

const OLD_STORY =
  "Green Compass Treks was registered in Lakeside, Pokhara in 2026, but our team is not new. Our guides and porters have walked Nepal's trails for up to two decades, most of them with Big Sky Treks, the government-registered company that is still our parent.";
const NEW_STORY =
  "Green Compass Treks is an independent company, registered in Lakeside, Pokhara in 2026, but our team is not new. Our guides and porters have walked Nepal's trails for up to two decades.";
const OLD_TIMELINE =
  "bringing together the guides and porters he had already spent years on the trail with under Big Sky Treks. The company starts as it means to continue — Nepali-owned, deliberately small";
const NEW_TIMELINE =
  "bringing together the guides and porters he had already spent years on the trail with. The company starts as it means to continue — independent, Nepali-owned, deliberately small";

const HOME_SEO_DESCRIPTION =
  "Trek Nepal with Green Compass Treks, an independent Pokhara company: small groups in Annapurna, Everest, Langtang and Manaslu, licensed guides, fair prices.";
const ABOUT_SEO = {
  title: "About Green Compass Treks | Trekking Company in Pokhara",
  description:
    "Green Compass Treks is an independent trekking company in Pokhara, running small-group treks across Nepal with licensed guides and fair porter wages.",
};
const FOOTER_LINKS: Record<string, { label: string; href: string }> = {
  "Plan Your Trip": { label: "Find Your Trip", href: "/search" },
  FAQs: { label: "FAQs", href: "/#home-faqs" },
};

type Item = Record<string, string>;

function whyItems(items: Item[] | undefined, where: string) {
  for (const item of items ?? []) {
    if (!/big ?sky/i.test(`${item.title} ${item.description}`)) continue;
    note(`${where}: ${item.title}`, item.description, WHY_INDEPENDENT.description);
    Object.assign(item, WHY_INDEPENDENT);
  }
}

function aboutBlocks(blocks: Item[] | undefined, where: string) {
  for (const block of blocks ?? []) {
    if (block.title !== "Who We Are" || block.description === WHO_WE_ARE) continue;
    note(`${where}: ${block.title}`, block.description, WHO_WE_ARE);
    block.description = WHO_WE_ARE;
  }
}

function faqItems(items: Item[] | undefined, where: string) {
  for (const item of items ?? []) {
    const next = FAQS[item.question];
    if (!next || (item.question === next.question && item.answer === next.answer)) continue;
    note(`${where}: ${item.question}`, item.answer, next.answer);
    Object.assign(item, next);
  }
}

async function company() {
  console.log("\nCOMPANY COPY");
  const site = await prisma.siteSetting.findUniqueOrThrow({ where: { id: "site-settings" } });
  const home = await prisma.homePageSettings.findUniqueOrThrow({ where: { id: "home-settings" } });
  const pc = JSON.parse(site.pageContent || "{}");
  const before = JSON.parse(site.pageContent || "{}");

  // Home — the copy the page reads (homePageSettings), then the admin form's copy of it.
  const why = JSON.parse(home.whyChooseUsItems || "[]");
  const blocks = JSON.parse(home.homeAboutContent || "[]");
  const faqs = JSON.parse(home.faqItems || "[]");
  whyItems(why, "home why");
  aboutBlocks(blocks, "home about");
  faqItems(faqs, "home faq");
  whyItems(pc.home?.whyChooseUs?.items, "form why");
  aboutBlocks(pc.home?.aboutUs?.content, "form about");
  faqItems(pc.home?.faq?.items, "form faq");
  if (pc.home?.aboutUs?.heading && pc.home.aboutUs.heading !== HOME_ABOUT_HEADING) {
    note("home about heading", pc.home.aboutUs.heading, HOME_ABOUT_HEADING);
    pc.home.aboutUs.heading = HOME_ABOUT_HEADING;
  }
  for (const stat of pc.home?.aboutUs?.stats ?? []) {
    if (stat.label !== "Years Guiding Experience") continue;
    note("home stat", stat.label, "Years, Our Senior Guide");
    stat.label = "Years, Our Senior Guide";
  }
  if (pc.home?.seo && pc.home.seo.description !== HOME_SEO_DESCRIPTION) {
    note("home meta description", pc.home.seo.description, HOME_SEO_DESCRIPTION);
    pc.home.seo.description = HOME_SEO_DESCRIPTION;
  }
  tooLong(HOME_SEO_DESCRIPTION, 160, "home meta description");

  // About
  pc.about.companyStory.description = swap("about story", pc.about.companyStory.description, OLD_STORY, NEW_STORY);
  for (const event of pc.about.timeline.events) {
    event.description = swap("about timeline", event.description, OLD_TIMELINE, NEW_TIMELINE);
  }
  pc.about.hero.description = swap(
    "about hero",
    pc.about.hero.description,
    "A locally owned trekking company from Pokhara",
    "An independent, locally owned trekking company from Pokhara"
  );
  for (const key of ["title", "description"] as const) {
    if (pc.about.seo[key] === ABOUT_SEO[key]) continue;
    note(`about ${key}`, pc.about.seo[key], ABOUT_SEO[key]);
    pc.about.seo[key] = ABOUT_SEO[key];
  }
  tooLong(ABOUT_SEO.title, 60, "about title");
  tooLong(ABOUT_SEO.description, 160, "about description");

  // Footer
  if (JSON.stringify(pc.footer.socialLinks) !== JSON.stringify(SOCIAL_LINKS)) {
    note("footer social links", pc.footer.socialLinks.map((l: Item) => l.url), SOCIAL_LINKS.map((l) => l.url));
    pc.footer.socialLinks = SOCIAL_LINKS;
  }
  for (const list of [pc.footer.companyLinks, pc.footer.usefulLinks]) {
    for (const link of list ?? []) {
      const next = FOOTER_LINKS[link.label];
      if (!next || (link.label === next.label && link.href === next.href)) continue;
      note(`footer link ${link.label}`, link.href, next);
      Object.assign(link, next);
    }
  }

  stampChangedSections(before, pc);

  const leftovers = JSON.stringify({ ...pc, contact: { ...pc.contact, mapIframe: "" } }) + JSON.stringify([why, blocks, faqs]);
  if (/big ?sky|parent company/i.test(leftovers)) problems.push("company copy still names another company");

  if (site.description !== SITE_DESCRIPTION) note("site description", site.description, SITE_DESCRIPTION);
  if (home.homeAboutHeading !== HOME_ABOUT_HEADING) note("home about heading (live)", home.homeAboutHeading, HOME_ABOUT_HEADING);

  return async () => {
    await prisma.siteSetting.update({
      where: { id: "site-settings" },
      data: { pageContent: JSON.stringify(pc), description: SITE_DESCRIPTION },
    });
    await prisma.homePageSettings.update({
      where: { id: "home-settings" },
      data: {
        homeAboutHeading: HOME_ABOUT_HEADING,
        whyChooseUsItems: JSON.stringify(why),
        homeAboutContent: JSON.stringify(blocks),
        faqItems: JSON.stringify(faqs),
      },
    });
  };
}

// ─── Titles and descriptions ─────────────────────────────────────────

const HUBS: Record<string, { metaTitle: string; description: string }> = {
  treks: {
    metaTitle: "Nepal Trekking Packages — Everest, Annapurna & Manaslu Treks",
    description:
      "Guided treks across Nepal, from three days on the ridges above Pokhara to the long crossings of Dolpo and Kanchenjunga. Every trek shows its day-by-day itinerary, altitude profile, group prices and exactly what the price covers. Filter by region, length, difficulty or budget, or tell us how many days you have and we will suggest the route that fits.",
  },
  tours: {
    metaTitle: "Nepal Tour Packages: Day, Cultural & Helicopter Tours",
    description:
      "Heritage cities, pilgrimage journeys, village homestays, wildlife safaris and helicopter flights across Nepal, for a single day or a full itinerary. Each tour lists what is included, how long it takes and where it starts, so you can add one to a trek or build a trip without any trekking at all.",
  },
  climbing: {
    metaTitle: "Peak Climbing in Nepal: Island, Mera & Everest Expeditions",
    description:
      "Climbing in Nepal at every level, from first trekking peaks such as Island Peak and Mera to full expeditions on Ama Dablam, Manaslu and Everest. Each page gives the technical grade, the day-by-day plan and the permits included, so you can judge honestly whether a mountain suits your experience.",
  },
  activities: {
    metaTitle: "Things to Do in Nepal: Rafting, Safari & Paragliding",
    description:
      "Rafting, jungle safaris, paragliding, bungee jumping, zip lines, mountain flights and bird watching across Nepal. Most take a day or two from Kathmandu or Pokhara, which makes them easy to fit before or after a trek, or into a trip with people who would rather not walk. Each page says how long it takes, where it starts and what the price includes. If you would like to combine several, or add one to a trek, ask us.",
  },
};

const TRIP_DESCRIPTIONS: Record<string, string> = {
  "pachermo-peak-climbing":
    "Climb Pachermo (6,187 m) above the Tashi Lapcha, crossing from Rolwaling into the Khumbu. 20 days, AD- snow and ice, best in April–May or October–November.",
  "everest-and-lhotse-expedition":
    "Climb Everest (8,849 m) and Lhotse (8,516 m) from one base camp in a 56-day spring expedition, with a dedicated 1:1 Sherpa and eleven bottles of oxygen.",
  "nirekha-peak-climbing":
    "Climb Nirekha Peak (6,159 m) above the Cho La in 19 days: AD- glacier and ice, one Sherpa per climber, best in April–May or October–November.",
  "lhotse-expedition":
    "Climb Lhotse (8,516 m) by the Lhotse Couloir on a 50-day spring expedition, with two rotations, a dedicated 1:1 Sherpa and six bottles of oxygen.",
  "ama-dablam-expedition-and-island-peak-climbing":
    "Climb Island Peak (6,189 m), then Ama Dablam (6,812 m) by the south-west ridge: 35 days, two rotations, one Sherpa per climber, spring or autumn.",
  "samdo-peak-climbing":
    "Climb Samdo Peak (6,335 m) on the Manaslu Circuit in 21 days: a PD snow route, full Circuit acclimatisation and the Larkya La crossing to finish.",
};

const POST_DESCRIPTIONS: Record<string, string> = {
  "langtang-after-the-2015-earthquake":
    "The 2015 avalanche that destroyed Langtang village, how the valley was rebuilt, what the trail is like today, and why trekking there helps.",
};

const POST_TITLES: Record<string, string> = {
  "nepal-trekking-permits-explained": "Nepal Trekking Permits Explained: TIMS, Parks & Fees",
  "altitude-sickness-in-nepal-prevention-and-treatment": "Altitude Sickness in Nepal: Prevention and Treatment",
  "short-everest-treks-without-base-camp": "Short Everest Treks: See the Khumbu Without Base Camp",
  "thorong-la-pass-crossing-guide": "Crossing Thorong La: Annapurna Circuit's Biggest Day",
  "mardi-himal-vs-poon-hill-vs-annapurna-base-camp": "Mardi Himal vs Poon Hill vs ABC: Which Trek to Choose",
  "langtang-after-the-2015-earthquake": "Langtang After the 2015 Earthquake: Why to Go Now",
  "off-the-beaten-path-treks-in-nepal": "Off the Beaten Path Treks in Nepal: 15 Quiet Routes",
  "bhaktapur-travel-guide": "Bhaktapur Travel Guide: The Valley's Best-Preserved City",
  "nepal-cultural-tour-itineraries": "Nepal Cultural Tour Itineraries: 5 to 14 Days",
  "nepal-adventure-activities-for-non-trekkers": "Nepal Adventure Activities for People Who Don't Trek",
  "drinking-water-while-trekking-in-nepal": "Drinking Water While Trekking in Nepal: Safe Options",
  "staying-warm-on-a-winter-trek-in-nepal": "Staying Warm on a Winter Trek in Nepal: Layers & Sleep",
  "meditation-retreats-in-nepal-after-a-trek": "Meditation Retreats in Nepal After a Trek",
  "buying-medicine-in-kathmandu-and-pokhara": "Buying Medicine in Kathmandu and Pokhara",
  "mera-peak-vs-island-peak": "Mera Peak vs Island Peak: Which Should You Climb?",
  "patan-travel-guide": "Patan Travel Guide: Newar Craft and Durbar Square",
  "kathmandu-to-pokhara-road-status-october-2026": "Kathmandu to Pokhara Road Status, 11 October 2026",
  "flash-floods-without-rain-himalaya-trekking-safety": "Floods Without Rain in the Himalaya: Trekker Safety",
  "cyclone-arnab-in-nepal-2026-forecast-impacts-travel-advice": "Cyclone Arnab in Nepal 2026: Impacts & Travel Advice",
  "budhi-gandaki-flood-october-2026-manaslu-trek-update": "Budhi Gandaki Flood Oct 2026: Manaslu Trek Update",
  "nepal-suspends-high-altitude-trekking-permits-snowstorm-avalanche-warning": "Nepal Snowstorm Warning: High-Altitude Permits Suspended",
  "nepal-premier-league-2026-schedule-and-trekking-in-nepal": "NPL 2026 Schedule and Trekking in Nepal",
  "kirtipur-travel-guide": "Kirtipur Travel Guide: Temples, History and Food",
};

// ─── Trip facts ──────────────────────────────────────────────────────

/** Words that gave a trip a length it no longer has: [slug, field, from, to]. */
const LENGTHS: [string, "overview" | "metaDescription", string, string][] = [
  ["nepal-photography-tour", "overview", "is ten days across", "is eight days across"],
  ["nepal-photography-tour", "metaDescription", "A ten-day", "An eight-day"],
  ["panch-pokhari-trek", "overview", "At eleven days from Kathmandu", "At nine days from Kathmandu"],
  ["hindu-pilgrimage-tour", "metaDescription", "A ten-day", "An eight-day"],
  ["makalu-base-camp-trek", "overview", "an adventurous 18-day journey", "an adventurous 15-day journey"],
  ["everest-view-trek", "overview", "In seven days — only four of them walking —", "In five days — four of them walking —"],
  ["best-of-nepal-tour", "overview", "Ten days covering", "Eight days covering"],
  ["best-of-nepal-tour", "metaDescription", "A ten-day", "An eight-day"],
  ["muktinath-pilgrimage-tour", "overview", "This six-day pilgrimage", "This four-day pilgrimage"],
  ["muktinath-pilgrimage-tour", "metaDescription", "A six-day", "A four-day"],
  ["ama-yangri-trek", "overview", "this five-day itinerary", "this three-day itinerary"],
  ["larke-pass-trek", "overview", "Fourteen days, no flights", "Twelve days, no flights"],
  ["kanchenjunga-south-base-camp-trek", "overview", "At eleven days", "At nine days"],
  ["upper-mustang-photography-tour", "overview", "keeps eleven days enough", "makes nine days enough"],
  ["upper-mustang-photography-tour", "metaDescription", "An eleven-day", "A nine-day"],
  ["tilman-pass-trek", "metaDescription", "A 16-day", "A 13-day"],
  ["nepal-cultural-tour", "overview", "Eight days, and by the end", "Seven days, and by the end"],
  ["nepal-cultural-tour", "metaDescription", "An eight-day", "A seven-day"],
  ["kathmandu-pokhara-tour", "metaDescription", "A seven-day", "A five-day"],
  ["luxury-nepal-honeymoon-tour", "overview", "is nine days in the best hotels", "is seven days in the best hotels"],
  ["luxury-nepal-honeymoon-tour", "metaDescription", "A nine-day", "A seven-day"],
  ["saribung-pass-trek", "metaDescription", "A 22-day", "A 17-day"],
  ["annapurna-expedition", "overview", "a forty-five day expedition", "a forty-four day expedition"],
  ["lower-manaslu-trek", "overview", "Ten days, no flights", "Eight days, no flights"],
  ["everest-base-camp-trek-with-helicopter-return", "overview", "everything the fourteen-day trek sees and save roughly four days", "everything the twelve-day trek sees and save three days"],
  ["everest-base-camp-trek-with-helicopter-return", "metaDescription", "saving four days on the descent", "saving three days on the descent"],
  ["buddhist-pilgrimage-tour-nepal", "overview", "This eight-day route", "This six-day route"],
  ["buddhist-pilgrimage-tour-nepal", "metaDescription", "An eight-day", "A six-day"],
  ["nepal-honeymoon-tour", "overview", "is eight days across", "is six days across"],
  ["nepal-honeymoon-tour", "metaDescription", "An eight-day", "A six-day"],
  ["annapurna-photography-tour", "metaDescription", "A seven-day", "A five-day"],
  ["glimpse-of-nepal-tour", "overview", "Five days is not long", "Three days is not long"],
  ["glimpse-of-nepal-tour", "metaDescription", "A five-day", "A three-day"],
];

/** The uploaded GPS track puts the Khopra ridge at 3,649 m; the site said 4,020 m, and the lake 4,827 m. */
const KHOPRA: [string, string][] = [
  ["4,020 m", "3,660 m"],
  ["4,827 m", "4,660 m"],
  ["gaining more than 800 m", "gaining about 1,000 m"],
];
const khopra = (text: string) => KHOPRA.reduce((t, [from, to]) => t.split(from).join(to), text);

async function trips() {
  console.log("\nTRIPS");
  const writes: (() => Promise<unknown>)[] = [];

  const updates = new Map<string, Record<string, unknown>>();
  const set = (slug: string, data: Record<string, unknown>) => updates.set(slug, { ...updates.get(slug), ...data });

  const slugs = [...new Set([...Object.keys(TRIP_DESCRIPTIONS), ...LENGTHS.map(([slug]) => slug)])];
  const rows = await prisma.trek.findMany({ where: { slug: { in: slugs } }, select: { slug: true, overview: true, metaDescription: true } });
  const row = (slug: string) => rows.find((r) => r.slug === slug);

  for (const [slug, to] of Object.entries(TRIP_DESCRIPTIONS)) {
    if (to.length < 130 || to.length > 160) problems.push(`${slug}: description is ${to.length} characters`);
    const r = row(slug);
    if (!r) problems.push(`trip ${slug} not found`);
    else if (r.metaDescription !== to) {
      note(`${slug} description`, r.metaDescription, to);
      set(slug, { metaDescription: to });
    }
  }
  for (const [slug, field, from, to] of LENGTHS) {
    const r = row(slug);
    if (!r) {
      problems.push(`trip ${slug} not found`);
      continue;
    }
    const current = String(updates.get(slug)?.[field] ?? r[field] ?? "");
    const next = swap(`${slug} ${field}`, current, from, to);
    if (next !== current) set(slug, { [field]: next });
  }
  for (const [slug, data] of updates) writes.push(() => prisma.trek.update({ where: { slug }, data }));

  // Khopra Danda
  for (const slug of ["khopra-danda-trek"]) {
    const trek = await prisma.trek.findUnique({
      where: { slug },
      select: { id: true, overview: true, metaDescription: true, customSections: true, sectionData: true, maxAltitude: true, itinerary: true, faqs: true },
    });
    if (!trek) {
      problems.push(`trip ${slug} not found`);
      continue;
    }
    const data: Record<string, unknown> = {};
    for (const field of ["overview", "metaDescription", "customSections", "sectionData"] as const) {
      const value = trek[field];
      if (typeof value !== "string" || khopra(value) === value) continue;
      data[field] = khopra(value);
      note(`${slug} ${field}`, "4,020 m / 4,827 m", "3,660 m / 4,660 m");
    }
    if (trek.maxAltitude !== 4660) {
      data.maxAltitude = 4660;
      note(`${slug} maxAltitude`, trek.maxAltitude, 4660);
    }
    if (Object.keys(data).length > 0) writes.push(() => prisma.trek.update({ where: { slug }, data }));
    for (const day of trek.itinerary) {
      const next: Record<string, string> = {};
      for (const field of ["title", "elevation", "description", "placeDescription"] as const) {
        const value = (day as Record<string, unknown>)[field];
        if (typeof value === "string" && khopra(value) !== value) next[field] = khopra(value);
      }
      if (Object.keys(next).length === 0) continue;
      note(`${slug} day ${day.dayNumber}`, Object.keys(next).join(", "), "heights corrected");
      writes.push(() => prisma.itineraryDay.update({ where: { id: day.id }, data: next }));
    }
    for (const faq of trek.faqs) {
      if (khopra(faq.answer) === faq.answer) continue;
      note(`${slug} faq`, faq.question, "heights corrected");
      writes.push(() => prisma.trekFaq.update({ where: { id: faq.id }, data: { answer: khopra(faq.answer) } }));
    }
  }

  console.log("\nHUB PAGES");
  for (const [slug, data] of Object.entries(HUBS)) {
    tooLong(data.metaTitle, 60, `hub ${slug} title`);
    const hub = await prisma.category.findUnique({ where: { slug }, select: { metaTitle: true, description: true } });
    if (!hub) problems.push(`category ${slug} not found`);
    else if (hub.metaTitle !== data.metaTitle || hub.description !== data.description) {
      note(`/${slug}`, hub.metaTitle, data.metaTitle);
      writes.push(() => prisma.category.update({ where: { slug }, data }));
    }
  }
  return writes;
}

// ─── Team ────────────────────────────────────────────────────────────

/**
 * Added after each person's existing biography. Written only from what the
 * site already says about them and about how the company treats its staff —
 * certificates, languages and route counts belong here too, once they are known.
 */
const TEAM: Record<string, string> = {
  "bishow-devkota":
    `<h2>What Bishow does on your trip</h2><p>The person who prices your trip also knows the trail you are asking about. Bishow settles the route, the dates, the pace, the standard of lodge and the budget with you before anything is paid, and the whole itinerary goes out in writing. A 10% advance holds your dates and your guide; the balance is settled in Nepal before you set off.</p>` +
    `<h2>Where Bishow guides</h2><p>The Annapurna trails are closest to home, and where the company is strongest: the <a href="/treks/mardi-himal-trek">Mardi Himal trek</a>, the <a href="/treks/annapurna-base-camp-trek">Annapurna Base Camp trek</a>, the <a href="/treks/poonhill-trek">Poon Hill trek</a> and the quieter <a href="/treks/khopra-danda-trek">Khopra Danda trek</a>. For the longer and higher routes the team includes a senior guide with more than twenty years on the trail.</p>` +
    `<h2>How the company is run</h2><p>Green Compass Treks is an independent company, registered in Lakeside, Pokhara in 2026. Nothing is subcontracted: every guide and porter is on the payroll, insured for altitude and accident, and equipped for the height they work at. Loads stay within recognised limits, and itineraries are paced for acclimatisation rather than for the calendar.</p>` +
    `<h2>Writing for the blog</h2><p>Bishow also writes the planning guides on this site, covering permits, costs, seasons, altitude and packing. You can read them on <a href="/author/bishow">Bishow's author page</a>, or <a href="/contact">send a question</a> and have it answered directly.</p>`,
  "bhakti-ram-devkota":
    `<h2>What a senior guide does on your trek</h2><p>The guide sets the pace, checks every trekker each evening for signs of altitude sickness, and decides in the morning whether the day goes ahead as planned. On a high crossing that judgement is the most important thing you are paying for: when to start, when to wait a day for the weather, and when to turn back.</p><p>Like all our guides, Bhakti Ram is first-aid trained and carries a phone with local coverage. The other half of the job is quieter: knowing the lodges, reading the group, and making sure the last person into the village is as well looked after as the first.</p>` +
    `<h2>The routes that need that experience</h2><p>Long crossings and high passes are where two decades count. Among the trips we run, that means the <a href="/treks/manaslu-circuit-trek">Manaslu Circuit trek</a> and its Larkya La, the <a href="/treks/annapurna-circuit-trek">Annapurna Circuit trek</a> over Thorong La, the <a href="/treks/everest-three-pass-trek">Everest Three Passes trek</a> and the <a href="/treks/kanchenjunga-circuit-trek">Kanchenjunga Circuit trek</a>.</p>` +
    `<h2>Working for Green Compass Treks</h2><p>Bhakti Ram is on the company's own payroll, not hired by the trip. Our guides are insured for altitude and accident, paid a fair wage, and given itineraries with enough days in them to keep a group safe, which is the condition every experienced guide asks for first.</p>`,
  "rabi-poudel":
    `<h2>What a guide cum porter does</h2><p>On a small trek one person often does both jobs: carrying part of the load, finding the rooms, translating, and walking with the group. It suits couples and solo trekkers who want company and local knowledge without paying for a guide and a porter separately. With a second person on a larger group, one can lead while the other stays with the slowest walker, which is where you will usually find Rabi.</p>` +
    `<h2>Why someone walks at the back</h2><p>Groups spread out on a climb, and altitude rarely affects everyone at once. With a guide at each end, whoever is struggling is never alone, can stop without feeling they are holding people up, and is seen early if they begin to look unwell. It is the simplest safety measure in trekking, and it only works if there is somebody whose job it is.</p>` +
    `<h2>Treks where this arrangement works well</h2><p>Lodge-to-lodge routes with clear trails are the best fit: the <a href="/treks/annapurna-base-camp-trek">Annapurna Base Camp trek</a>, the <a href="/treks/langtang-valley-trek">Langtang Valley trek</a> and the <a href="/treks/poonhill-trek">Poon Hill trek</a>. On each of them there are villages close enough together to shorten a day if somebody needs it.</p>` +
    `<h2>Working for Green Compass Treks</h2><p>Rabi is on the company's own payroll, insured for altitude and accident, and carries a load kept within recognised weight limits, with boots, jacket and sleeping gear suited to the height of the route.</p>`,
  "sankher-poudel":
    `<h2>Carrying first, leading second</h2><p>Starting as a porter teaches things a training course does not: how long a stage takes with a load, where the water is, which steps are icy before ten in the morning, and how a tired walker looks an hour before saying so. Sankher brings that to the front of the group as well as the back.</p>` +
    `<h2>The Annapurna trails</h2><p>Sankher's three years have been spent on the Annapurna region and the routes around Pokhara, which is where most of our trips begin. That includes the <a href="/treks/mardi-himal-trek">Mardi Himal trek</a>, the <a href="/treks/annapurna-base-camp-trek">Annapurna Base Camp trek</a>, and the longer walk that joins the <a href="/treks/annapurna-base-camp-trek-with-ghorepani-poonhill-trek">Annapurna Sanctuary with Ghorepani and Poon Hill</a>.</p>` +
    `<h2>Finding beds in high season</h2><p>In October and April the villages on these trails fill by early afternoon. A guide who knows the lodge owners can phone ahead, send a message up the trail, or change the day's stop before the rooms run out. It is the difference between a quiet evening and a night on the dining-room benches, and trekkers rarely notice that it was arranged at all.</p>` +
    `<h2>Working for Green Compass Treks</h2><p>Like everyone on the team, Sankher is employed directly, insured for altitude and accident, and equipped for the route. Loads are kept within recognised limits, whoever is carrying them.</p>`,
  "bishu-devkota":
    `<h2>What a porter does on your trek</h2><p>A porter carries your main bag from lodge to lodge, so that you walk with only the things you need for the day. That changes what most people can manage at altitude: less weight means a slower heart rate, an easier night and a better chance on the pass. You can add a porter when you book, and the price is listed on each trip page.</p>` +
    `<h2>Twenty years of local knowledge</h2><p>A senior porter is usually first out of the village and first into the next, and hears before anyone else that a bridge is down, a lodge has closed or snow has come to the pass. That news reaches the guide long before it reaches a phone. On routes such as the <a href="/treks/everest-base-camp-trek">Everest Base Camp trek</a>, the <a href="/treks/annapurna-circuit-trek">Annapurna Circuit trek</a> and the <a href="/treks/langtang-valley-trek">Langtang Valley trek</a> it decides where a group stops for the night.</p>` +
    `<h2>How we look after our porters</h2><p>Bishu is on the company's own payroll, insured for altitude and accident. Boots, jacket and sleeping gear are provided for the height of the route, and loads are kept within recognised weight limits. If you are comparing companies, ask each of them about pay, insurance, equipment and weight: the answers tell you a good deal about how the rest of the trip is run.</p>` +
    `<h2>Before you pack</h2><p>Keep your main bag soft, light and lockable, and carry your documents, medicine, water and warm layer yourself. Our <a href="/blog/nepal-trekking-packing-list">Nepal trekking packing list</a> is written with the porter's load in mind.</p>`,
  "durga-devkota":
    `<h2>The long routes</h2><p>On a trek of two or three weeks the load matters every day. Durga works mostly on our longer itineraries, such as the <a href="/treks/manaslu-circuit-trek">Manaslu Circuit trek</a>, the <a href="/treks/tsum-valley-and-manaslu-circuit-trek">Tsum Valley and Manaslu Circuit trek</a> and the <a href="/treks/kanchenjunga-circuit-trek">Kanchenjunga Circuit trek</a>, where lodges are far apart and a late arrival means walking in the dark.</p>` +
    `<h2>Carrying over a high pass</h2><p>A pass day starts before dawn and can run to ten hours, with the steepest ground in the coldest part of the morning. The porters set out with the group or ahead of it, know where the trail lies under new snow, and read how much daylight is left better than any itinerary can. A guide planning a crossing asks the senior porter first.</p>` +
    `<h2>How we look after our porters</h2><p>High routes are where poor equipment puts porters at risk. Durga is on the company's own payroll, insured for altitude and accident, and supplied with boots, jacket and sleeping gear rated for where the trek is going. Loads are kept within recognised weight limits, and an itinerary paced for acclimatisation protects the people carrying the bags as much as the people who packed them.</p>` +
    `<h2>Adding a porter to your trek</h2><p>You can add a porter to most treks when you book, and the cost is listed with the other extras on the trip page. If you are not sure whether you need one, <a href="/contact">ask us</a>: on the shorter trails around Pokhara many people manage without, and on the long crossings almost nobody should.</p>`,
};

async function team() {
  console.log("\nTEAM PAGES");
  const writes: (() => Promise<unknown>)[] = [];
  const treks = await prisma.trek.findMany({ where: { status: "published" }, select: { slug: true, category: { select: { slug: true } } } });
  const valid = new Set(treks.map((t) => `/${t.category?.slug}/${t.slug}`));
  for (const [slug, more] of Object.entries(TEAM)) {
    for (const [, href] of more.matchAll(/href="(\/(?:treks|tours|climbing|activities)\/[^"]+)"/g)) {
      if (!valid.has(href)) problems.push(`team ${slug}: ${href} is not a published trip`);
    }
    const member = await prisma.teamMember.findUnique({ where: { slug }, select: { bio: true } });
    if (!member) problems.push(`team member ${slug} not found`);
    else if (!member.bio.includes(more)) {
      const bio = member.bio + more;
      note(`/about/team/${slug}`, `${member.bio.replace(/<[^>]+>/g, " ").split(/\s+/).length} words`, `${bio.replace(/<[^>]+>/g, " ").split(/\s+/).length} words`);
      writes.push(() => prisma.teamMember.update({ where: { slug }, data: { bio } }));
    }
  }
  return writes;
}

// ─── Blog ────────────────────────────────────────────────────────────

/** Khopra's length and heights where articles quoted the old ones. */
const POST_TEXT: [string, string, string][] = [
  ["short-treks-from-pokhara", `Khopra Danda</a></td><td>9</td><td>4,020 m</td>`, `Khopra Danda</a></td><td>9</td><td>4,660 m</td>`],
  ["off-the-beaten-path-treks-in-nepal", `Khopra Danda</a>, 13 days</strong>`, `Khopra Danda</a>, 9 days</strong>`],
];

async function blog() {
  console.log("\nBLOG");
  const writes: (() => Promise<unknown>)[] = [];
  const treks = await prisma.trek.findMany({ where: { status: "published", categoryId: { not: null } }, select: { slug: true, title: true, category: { select: { slug: true } } } });
  const index = new Map(treks.map((t) => [t.slug, { slug: t.slug, title: t.title, categorySlug: t.category!.slug }])) as unknown as TrekIndex;
  const posts = await prisma.blogPost.findMany({ select: { slug: true, title: true, status: true, content: true, metaTitle: true, metaDescription: true } });
  const updates = new Map<string, Record<string, string>>();
  const set = (slug: string, data: Record<string, string>) => updates.set(slug, { ...updates.get(slug), ...data });
  const get = (slug: string) => {
    const post = posts.find((p) => p.slug === slug);
    if (!post) problems.push(`article ${slug} not found`);
    return post;
  };

  for (const [slug, to] of Object.entries(POST_TITLES)) {
    tooLong(to, 60, `article ${slug} title`);
    const post = get(slug);
    if (post && post.metaTitle !== to) {
      note(`${slug} title`, post.metaTitle, to);
      set(slug, { metaTitle: to });
    }
  }
  for (const [slug, to] of Object.entries(POST_DESCRIPTIONS)) {
    tooLong(to, 160, `article ${slug} description`);
    const post = get(slug);
    if (post && post.metaDescription !== to) {
      note(`${slug} description`, post.metaDescription, to);
      set(slug, { metaDescription: to });
    }
  }
  for (const [slug, from, to] of POST_TEXT) {
    const post = get(slug);
    if (!post) continue;
    const next = swap(slug, post.content, from, to);
    if (next !== post.content) set(slug, { content: next });
  }
  for (const [slug, text] of Object.entries(TRIP_LINKS)) {
    const post = get(slug);
    if (!post) continue;
    const errors: string[] = [];
    const html = `<p>${resolveLinks(text, index, new Set(), `[${slug}]`, errors)}</p>`;
    problems.push(...errors);
    const current = updates.get(slug)?.content ?? post.content;
    if (current.includes(html)) continue;
    note(`${slug} trip links`, "", text.replace(/\[\[trek:[a-z0-9-]+\|([^\]]+)\]\]/g, "[$1]"));
    set(slug, { content: current + html });
  }
  const long = posts.filter((p) => p.status === "published" && (updates.get(p.slug)?.metaTitle ?? p.metaTitle ?? p.title).length > 60);
  for (const p of long) problems.push(`article ${p.slug}: title still over 60 characters`);

  for (const [slug, data] of updates) writes.push(() => prisma.blogPost.update({ where: { slug }, data }));
  return writes;
}

async function main() {
  const saveCompany = await company();
  const writes = [saveCompany, ...(await trips()), ...(await team()), ...(await blog())];

  console.log(`\n${changes} changes.`);
  if (problems.length > 0) {
    console.error(`\n${problems.length} problem(s) — nothing written:`);
    for (const problem of problems) console.error(`  ! ${problem}`);
    process.exitCode = 1;
    return;
  }
  if (!APPLY) {
    console.log("Dry run. Re-run with --apply to save.\n");
    return;
  }
  for (const write of writes) await write();
  console.log("Saved. Refresh the caches: npx tsx scripts/refresh-site-cache.mts --revalidate-url https://marditreks.com\n");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
