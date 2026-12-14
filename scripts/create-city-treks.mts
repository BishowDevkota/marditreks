/**
 * Create trek pages in the catalogue's current shape: a Kathmandu-to-Kathmandu
 * trip with no arrival or departure day, airport transfers and Kathmandu hotel
 * nights sold as add-ons, a hero image and a gallery.
 *
 * scripts/create-new-treks.mts wrote the older complete-package shape (arrival
 * and departure days, airport pickup included); the package-variants and
 * city-add-on scripts later turned those into what is live now. This writes
 * that end state directly, matching a live trek such as
 * api-himal-base-camp-trek field for field.
 *
 * A slug that already exists is skipped untouched: it only ever adds treks.
 * The photos must be in Cloudinary first:
 *
 *   npx tsx scripts/create-city-treks.mts --upload-plan /tmp/plan.json   # writes the photo upload plan
 *   npx tsx scripts/images/upload.mts /tmp/plan.json /tmp/uploaded.json
 *   npx tsx scripts/create-city-treks.mts                                  # dry run
 *   npx tsx scripts/create-city-treks.mts --apply                          # creates as drafts
 *   npx tsx scripts/create-city-treks.mts --apply --publish
 *
 * Applying also clears the trek, home and category caches in Redis, as the
 * admin does on save. Pages the running site has already rendered (home, the
 * category pages, the sitemap) still need revalidating there.
 */
import "dotenv/config";
import { writeFileSync } from "node:fs";
import { prisma } from "../lib/prisma";
import { cloudinary } from "../lib/cloudinary";
import { cacheKeys, invalidateCachePattern } from "../lib/redis";
import { AIRPORT_PRICE, AIRPORT_TITLE, CITY_NIGHT_PRICE, CITY_NIGHT_TITLE, extrasSentence } from "../lib/city-addons";
import { buildAddons, buildCustomSections, buildSectionData, buildSectionOrder, type Addon } from "./trek-content/build";
import type { NewTrek, TrekPhoto } from "./new-treks/types";
import { saipalBaseCampPhotos, saipalBaseCampTrek } from "./new-treks/saipal-base-camp";

type CityTrek = {
  trek: NewTrek;
  /** First is the hero, the rest the gallery. */
  photos: TrekPhoto[];
  /** Completes "…the permits and the ___ nights on the trail are included". */
  trailNights: string;
  /** The inclusion line for nights on the trail. */
  trailAccommodation: string;
};

const CITY_TREKS: CityTrek[] = [
  {
    trek: saipalBaseCampTrek,
    photos: saipalBaseCampPhotos,
    trailNights: "homestay and camping",
    trailAccommodation: "Homestay and simple lodge accommodation in the villages up to Dotale, and tented camps above it.",
  },
];

const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const PUBLISH = args.includes("--publish");
const planAt = args.indexOf("--upload-plan");
const UPLOAD_PLAN = planAt >= 0 ? args[planAt + 1] : null;

const CATEGORY_SLUG = "treks";
const SUBTITLE = "Kathmandu to Kathmandu";
const MAX_GROUP_SIZE = 12;
/** Per-person steps above the base (largest-group) price, as on every other trek. */
const TIER_STEPS: [string, number][] = [
  ["1-1", 125],
  ["2-4", 100],
  ["5-7", 75],
  ["8-10", 50],
  ["11-14", 25],
  ["15-100", 0],
];
const WEEKDAYS = new Set(["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]);

/** As written by scripts/apply-city-addons.mts, which owns the wording; keep the two in step. */
const CITY_ADDONS: Addon[] = [
  {
    title: AIRPORT_TITLE,
    description:
      "A private transfer in both directions, in one price, for up to 6 people travelling together. When you land at Tribhuvan International Airport in Kathmandu, our driver meets you in the arrivals hall and takes you to your hotel; on the day you fly home, we collect you from your hotel and take you back to the airport. One add-on covers both the arrival and the departure transfer for a group of up to 6 people, so do not add it again for the way back. For a larger group, add it once for every 6 people or part of 6: 1 to 6 people add it once, 7 to 12 twice, 13 to 18 three times, and a group of 20 adds it four times. Send us your flight numbers and arrival and departure times when you book.",
    unit: "group of up to 6, arrival and departure",
    pricePerUnit: AIRPORT_PRICE,
  },
  {
    title: CITY_NIGHT_TITLE,
    description:
      "An extra hotel night in Kathmandu, before or after the trek. You stay in a good-quality hotel in the city, in a private twin or double room for one or two people, and breakfast is included. The price is per room per night, not per person, so two people sharing a room pay it once. Add one for every night you need: the night you land in Kathmandu, the night the trek ends, or a spare night before your flight home. Tell us under Special Requests when you book which dates each night is for, and we reserve the room and confirm it with your booking.",
    unit: "room per night",
    pricePerUnit: CITY_NIGHT_PRICE,
  },
];
const EXTRAS = extrasSentence(CITY_ADDONS.map((a) => a.title))!;
const LEFT_OUT = "airport pickup and drop-off and your hotel nights in Kathmandu before and after the trek";

const ul = (items: string[]) => `<ul>${items.map((t) => `<li><p>${t}</p></li>`).join("")}</ul>`;

/** Same sums as publicId() in scripts/images/upload.mts, so the ids match what it uploaded. */
function imageId(slug: string, file: string, i: number): string {
  const stem = file
    .replace(/\.[a-z0-9]+$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `mardi-treks/${slug}/${slug}-${String(i).padStart(2, "0")}-${stem}`;
}

function validate({ trek: t, photos }: CityTrek, errors: string[]) {
  const c = t.content;
  const at = `[${c.slug}]`;
  if (c.highlights.length !== 5) errors.push(`${at} expected 5 highlights, got ${c.highlights.length}`);
  if (c.sections.length !== 5) errors.push(`${at} expected 5 detail sections, got ${c.sections.length}`);
  if (c.faqs.length !== 10) errors.push(`${at} expected 10 FAQs, got ${c.faqs.length}`);
  if (!WEEKDAYS.has(c.fixedDepartureDay)) errors.push(`${at} bad fixedDepartureDay "${c.fixedDepartureDay}"`);
  if (!Number.isInteger(c.porterDays) || c.porterDays < 1) errors.push(`${at} bad porterDays ${c.porterDays}`);
  if ((c.overview.match(/<p>/g) ?? []).length !== 2) errors.push(`${at} overview must be exactly 2 paragraphs`);
  if (!t.region) errors.push(`${at} needs a region`);
  if (photos.length !== 7) errors.push(`${at} expected 7 photos (hero + 6), got ${photos.length}`);
  if (t.days.length < 5) errors.push(`${at} only ${t.days.length} days`);
  if (/^Arrival in Nepal/.test(t.days[0].title) || /^Departure from Nepal/.test(t.days[t.days.length - 1].title)) {
    errors.push(`${at} a Kathmandu-to-Kathmandu trip has no arrival or departure day`);
  }
  for (const [i, d] of t.days.entries()) {
    const n = `${at} day ${i + 1}`;
    if (!d.title || !d.html) errors.push(`${n} missing title or description`);
    if (d.lat < 26 || d.lat > 31 || d.lng < 79 || d.lng > 89) errors.push(`${n} coordinates outside Nepal`);
    const words = d.html.replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length;
    if (words < 90) errors.push(`${n} description is thin (${words} words)`);
  }
}

function build(entry: CityTrek) {
  const { trek: t, photos } = entry;
  const c = t.content;
  const days = t.days.length;
  const inc = c.inclusions;
  return {
    overview:
      `<p>The domestic flights in and out, your licensed guide, the permits and the ${entry.trailNights} nights on the trail are included; ` +
      `${LEFT_OUT} are not. ${EXTRAS}</p>` +
      c.overview,
    inclusions: ul([
      ...(inc.flights ?? []),
      ...inc.transport,
      ...(inc.cityAccommodation ?? []),
      entry.trailAccommodation,
      inc.permits,
      "Professional English-speaking licensed trekking guide.",
      "Three meals a day (breakfast, lunch, and dinner) during the trek.",
      "Group trekking map for route guidance.",
      "First aid kit carried by the guide.",
      ...(inc.extra ?? []),
      "All government taxes, permit fees, and service charges.",
    ]),
    exclusions: ul([
      "Travel insurance, including emergency helicopter evacuation coverage.",
      "Personal trekking equipment and clothing.",
      "Porter service (available as an add-on).",
      c.exclusions.cityMeals,
      "Snacks, bottled water, hot showers, Wi-Fi, charging fees, and alcoholic or soft drinks.",
      ...(c.exclusions.extra ?? []),
      "Personal expenses such as laundry, phone calls, and souvenirs.",
      "Tips for guides, drivers, and support staff.",
      c.exclusions.unforeseen ?? "Any additional accommodation, transportation, or expenses caused by unforeseen circumstances beyond the itinerary.",
      "Accommodation and meals in Kathmandu unless mentioned in the itinerary (extra hotel nights are available as an add-on).",
      "Airport arrival and departure transfers in Kathmandu (available as an add-on).",
    ]),
    faqs: [
      ...c.faqs,
      {
        question: `What is not included in the ${c.title}?`,
        answer: `${LEFT_OUT[0].toUpperCase()}${LEFT_OUT.slice(1)}. ${EXTRAS} Everything on the ${days}-day itinerary itself is included as listed above.`,
      },
    ],
    sectionData: {
      ...buildSectionData(c),
      fixedDepartures: {
        heading: "Fixed Departures",
        description: "This trek runs every week on the selected day. Choose custom dates for one-off departures.",
      },
    },
    addons: [...buildAddons(c), ...CITY_ADDONS],
    waypoints: t.days.map((d, i) => ({ lng: d.lng, lat: d.lat, label: d.accommodation, description: d.placeDescription, dayNumber: i + 1 })),
    hero: imageId(c.slug, photos[0].file, 0),
    gallery: photos.slice(1).map((ph, i) => ({ imageId: imageId(c.slug, ph.file, i + 1), alt: ph.alt, caption: ph.caption })),
  };
}

async function main() {
  const errors: string[] = [];
  for (const entry of CITY_TREKS) validate(entry, errors);
  if (errors.length) {
    console.error("Definition errors:\n" + errors.map((e) => "  - " + e).join("\n"));
    process.exitCode = 1;
    return;
  }

  if (UPLOAD_PLAN) {
    // The shape scripts/images/upload.mts reads; photo 0 is the hero.
    const plan = CITY_TREKS.map(({ trek, photos }) => ({
      slug: trek.content.slug,
      images: photos.map((ph, i) => ({
        role: i === 0 ? "hero" : "gallery",
        file: ph.file,
        url: ph.url,
        licence: "Public domain",
        artist: ph.artist,
        descriptionUrl: `https://commons.wikimedia.org/wiki/${encodeURIComponent(ph.commons.replace(/ /g, "_"))}`,
      })),
    }));
    writeFileSync(UPLOAD_PLAN, JSON.stringify(plan, null, 1));
    console.log(`Wrote the upload plan for ${plan.length} trek(s) to ${UPLOAD_PLAN}.`);
    return;
  }

  const category = await prisma.category.findUnique({ where: { slug: CATEGORY_SLUG }, select: { id: true } });
  if (!category) throw new Error(`no "${CATEGORY_SLUG}" category`);
  const existing = new Set((await prisma.trek.findMany({ select: { slug: true } })).map((t) => t.slug));

  const toCreate: Array<CityTrek & { built: ReturnType<typeof build> }> = [];
  for (const entry of CITY_TREKS) {
    const c = entry.trek.content;
    if (existing.has(c.slug)) {
      console.log(`SKIP    ${c.slug} — already in the database`);
      continue;
    }
    const built = build(entry);
    // Every photo must already be in Cloudinary under the id the page will ask for.
    const missing: string[] = [];
    for (const id of [built.hero, ...built.gallery.map((g) => g.imageId)]) {
      try {
        await cloudinary.api.resource(id);
      } catch {
        missing.push(id);
      }
    }
    if (missing.length) {
      throw new Error(`[${c.slug}] not in Cloudinary yet (run scripts/images/upload.mts first):\n  ${missing.join("\n  ")}`);
    }

    toCreate.push({ ...entry, built });
    const t = entry.trek;
    console.log(
      `CREATE  ${c.slug}\n` +
        `        ${c.title} · ${t.days.length} days · ${t.difficulty} · max ${t.maxAltitude} m · from $${t.price}\n` +
        `        ${built.faqs.length} FAQs · ${buildCustomSections(c).length} sections · hero + ${built.gallery.length} photos · ` +
        `add-ons: ${built.addons.map((a) => `${a.title} $${a.pricePerUnit}`).join(", ")}`,
    );
  }

  if (!toCreate.length) {
    console.log("\nNothing to create.");
    return;
  }
  if (!APPLY) {
    console.log(`\nDry run — ${toCreate.length} trek(s) would be created. Re-run with --apply.`);
    return;
  }

  for (const { trek: t, built } of toCreate) {
    const c = t.content;
    await prisma.trek.create({
      data: {
        title: c.title,
        slug: c.slug,
        subtitle: SUBTITLE,
        categoryId: category.id,
        price: t.price,
        duration: t.days.length,
        difficulty: t.difficulty,
        maxGroupSize: MAX_GROUP_SIZE,
        maxAltitude: t.maxAltitude,
        bestTime: c.bestTime,
        overview: built.overview,
        inclusions: built.inclusions,
        exclusions: built.exclusions,
        heroImage: built.hero,
        customSections: JSON.stringify(buildCustomSections(c)),
        sectionData: JSON.stringify(built.sectionData),
        sectionOrder: JSON.stringify(buildSectionOrder(c)),
        addons: JSON.stringify(built.addons),
        fixedDepartureDays: JSON.stringify([c.fixedDepartureDay]),
        customStartDates: JSON.stringify([]),
        waypoints: JSON.stringify(built.waypoints),
        centerLng: t.center[0],
        centerLat: t.center[1],
        zoom: t.zoom,
        pitch: 45,
        metaTitle: c.meta.title,
        metaDescription: c.meta.description,
        keywords: c.meta.keywords,
        tags: c.meta.tags,
        status: PUBLISH ? "published" : "draft",
        ...(PUBLISH ? { publishedAt: new Date() } : {}),
        itinerary: {
          create: t.days.map((d, i) => ({
            dayNumber: i + 1,
            title: d.title,
            description: d.html,
            elevation: d.elevation,
            accommodation: d.accommodation,
            placeDescription: d.placeDescription,
          })),
        },
        pricingTiers: { create: TIER_STEPS.map(([groupSize, step]) => ({ groupSize, pricePerPerson: t.price + step })) },
        faqs: { create: built.faqs },
        galleryImages: { create: built.gallery },
      },
    });
    console.log(`  created ${c.slug} (${PUBLISH ? "published" : "draft"})`);
  }

  await Promise.all([
    invalidateCachePattern(cacheKeys.pattern.treks),
    invalidateCachePattern(cacheKeys.pattern.home),
    invalidateCachePattern(cacheKeys.pattern.category),
  ]);
  console.log("Cleared the trek, home and category caches in Redis.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
