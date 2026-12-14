/**
 * Database changes from the SEO audit of 3 December 2026.
 *
 *   · reviews        every review the generator wrote (scripts/randomize-reviews.mts,
 *                    since removed) is deleted; only reviews a signed-in guest
 *                    submitted (they carry a userId) are kept
 *   · in/ex vs add-ons
 *                    nothing sold as an add-on is listed as included, and every
 *                    add-on that replaces an excluded item says so in the
 *                    exclusions ("… (available as an add-on)"); the domestic-flight
 *                    lines no longer say "including airport transfers" on trips
 *                    that sell the Kathmandu airport transfers separately; split
 *                    exclusion lists are merged into one
 *   · in/ex summary  the per-trip summary above the lists is cleared: it repeated
 *                    the lists in other words and contradicted them on some trips
 *                    (Everest Base Camp: "Kathmandu accommodation … included")
 *   · group size     FAQs that cap groups at twelve explain the price tiers above
 *                    twelve (larger parties walk as separate groups)
 *   · regions        (removed 13 December 2026, with the region pages and the
 *                    trek region fields they set)
 *   · typos          "Whatshapp" in the header bar; the Mardi Himal + ABC trip is
 *                    titled to match its URL; "form" → "from" in add-on text
 *   · author         Bishow's full name, photo and a bio that agrees with the team page
 *   · home page      title aimed at "Nepal trekking company in Pokhara"; the
 *                    "independent / Nepali-owned / cost-effective" wording said once
 *   · descriptions   category meta descriptions trimmed to 155 characters, and the
 *                    article descriptions a page would cut off with "…"
 *   · FAQs           "Where does X start and finish?" answers that only quoted the
 *                    itinerary's first and last day titles are deleted
 *
 * Prices are not touched. Text edits name the exact words they replace and are
 * reported when those words are missing, so nothing rewritten since in the admin
 * is overwritten. Running it twice changes nothing.
 *
 *   npx tsx scripts/apply-seo-audit-2026-12-03.mts            # dry run
 *   npx tsx scripts/apply-seo-audit-2026-12-03.mts --apply
 */
import "dotenv/config";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { prisma } from "../lib/prisma";
import { AIRPORT_TITLE, BUS_TITLE, CITY_NIGHT_TITLE, FLIGHT_TITLE } from "../lib/city-addons";
import { stampChangedSections } from "../lib/page-content-dates";

const APPLY = process.argv.includes("--apply");
const BACKUP_DIR = fileURLToPath(new URL("../../backups/", import.meta.url));
const STAMP = new Date().toISOString().replace(/[:.]/g, "-");
const problems: string[] = [];
const counts: Record<string, number> = {};
const bump = (key: string, n = 1) => (counts[key] = (counts[key] ?? 0) + n);
const backup: Record<string, unknown> = {};

const short = (v: unknown) => {
  const s = typeof v === "string" ? v : JSON.stringify(v);
  return s && s.length > 150 ? `${s.slice(0, 147)}…` : s;
};
function note(where: string, from: unknown, to: unknown) {
  console.log(`  ${where}\n      ${short(from)}\n    → ${short(to)}`);
}
/** Replaces `from` with `to`, or reports that it is missing. Already replaced is fine. */
function swap(where: string, text: string, from: string, to: string): string {
  if (text.includes(from)) {
    note(where, from, to);
    return text.split(from).join(to);
  }
  if (!text.includes(to)) problems.push(`${where}: "${from.slice(0, 80)}" not found`);
  return text;
}

/* ------------------------------------------------------------------ */
/* 1. Reviews                                                          */
/* ------------------------------------------------------------------ */

async function reviews() {
  console.log("\n# Reviews");
  // A guest's own review is created signed in (app/api/reviews) and so
  // carries a userId; every generated one has none.
  const generated = await prisma.trekReview.findMany({ where: { userId: null } });
  const kept = await prisma.trekReview.count({ where: { userId: { not: null } } });
  console.log(`  generated reviews to delete: ${generated.length}; guest reviews kept: ${kept}`);
  backup.reviews = generated;
  bump("reviews deleted", generated.length);
  if (APPLY && generated.length > 0) {
    await prisma.trekReview.deleteMany({ where: { id: { in: generated.map((r) => r.id) } } });
  }
}

/* ------------------------------------------------------------------ */
/* 2. Inclusions and exclusions against the add-ons                    */
/* ------------------------------------------------------------------ */

const plain = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const LI = /<li[^>]*>[\s\S]*?<\/li>/g;
const li = (text: string) => `<li><p>${text}</p></li>`;

/** The list items of a stored list, or null when it holds anything besides lists, empty paragraphs and the section's own heading. */
function listItems(html: string): string[] | null {
  const rest = html
    .replace(/<ul[^>]*>[\s\S]*?<\/ul>/g, "")
    .replace(/<p>\s*<\/p>/g, "")
    // A heading typed into the editor repeats the card's own "What's Included".
    .replace(/<h[2-4][^>]*>\s*(?:What(?:'|&#39;|’)s (?:Included|Excluded))?\s*<\/h[2-4]>/gi, "")
    .trim();
  if (plain(rest)) return null;
  return html.match(LI) ?? [];
}

type Addon = { title: string; description?: string; unit?: string; pricePerUnit?: number };

const AIRPORT_EXCLUSION = "Airport arrival and departure transfers in Kathmandu (available as an add-on).";
const PORTER_EXCLUSION = "Porter service (available as an add-on).";
const NIGHTS_EXCLUSION = "Extra hotel nights before or after the trip (available as an add-on).";
const POKHARA_EXCLUSION = "Travel between Kathmandu and Pokhara (a flight or a tourist bus seat is available as an add-on).";
const NIGHTS_NOTE = " (extra hotel nights are available as an add-on)";

/** Public-transport lines on the trips that sell a private jeep instead. */
const JEEP_INCLUSIONS: Record<string, string> = {
  "Transportation from Kathmandu to Maccha Khola and Maccha Khola to Kathmandu as per the itinerary.":
    "Public transport between Kathmandu and Machha Khola in both directions, as per the itinerary (a private jeep is available as an add-on).",
  "Transportation between Kathmandu, Machha Khola, Dharapani, and Kathmandu as per the itinerary.":
    "Public transport from Kathmandu to Machha Khola and from Dharapani back to Kathmandu, as per the itinerary (a private jeep is available as an add-on for either leg).",
  "Public transportation between Kathmandu, Maccha Khola, Dharapani, and Kathmandu as per the itinerary.":
    "Public transport from Kathmandu to Machha Khola and from Dharapani back to Kathmandu, as per the itinerary (a private jeep is available as an add-on for either leg).",
};

function fixLists(slug: string, inclusions: string, exclusions: string, addons: Addon[]) {
  const titles = new Set(addons.map((a) => a.title));
  const has = (t: string) => titles.has(t);
  const inc = listItems(inclusions);
  const exc = listItems(exclusions);
  if (!inc || !exc) {
    problems.push(`${slug}: inclusions or exclusions hold text outside a list — left as they are`);
    return null;
  }
  const changes: string[] = [];
  const rewrite = (items: string[], fn: (text: string) => string, label: string) =>
    items.map((item) => {
      const text = plain(item);
      const next = fn(text);
      if (next === text) return item;
      changes.push(`${label}: "${text}" → "${next}"`);
      return li(next);
    });

  let incItems = inc;
  let excItems = exc;

  if (has(AIRPORT_TITLE)) {
    // The domestic flight's own transfers stay included; the international
    // arrival and departure transfers are the add-on.
    incItems = rewrite(incItems, (t) => {
      if (!/,? including airport transfers?\.$/i.test(t)) return t;
      const oneWay = /^(?:Domestic flight from )?(?:Lukla|Nepalgunj) to Kathmandu\b/i.test(t);
      return t.replace(
        /,? including airport transfers?\.$/i,
        oneWay ? ", including the transfer from the domestic terminal to your hotel." : ", including transfers between your hotel and the domestic terminal in Kathmandu."
      );
    }, "included");
    excItems = rewrite(excItems, (t) => (/^Airport pickup and drop-off in Kathmandu\.?$/i.test(t) ? AIRPORT_EXCLUSION : t), "excluded");
    if (!excItems.some((i) => /airport (?:arrival|pick-?up|transfer)/i.test(plain(i)))) {
      excItems.push(li(AIRPORT_EXCLUSION));
      changes.push(`excluded + "${AIRPORT_EXCLUSION}"`);
    }
  }

  if (has("Porter")) {
    excItems = rewrite(excItems, (t) => (/^Porter services? \(available at an additional cost\)\.?$/i.test(t) ? PORTER_EXCLUSION : t), "excluded");
    if (!excItems.some((i) => /^porter/i.test(plain(i)))) {
      excItems.push(li(PORTER_EXCLUSION));
      changes.push(`excluded + "${PORTER_EXCLUSION}"`);
    }
  }

  if (has(CITY_NIGHT_TITLE)) {
    excItems = rewrite(excItems, (t) => {
      if (/add-on/i.test(t)) return t;
      if (!/^Accommodation and meals (?:in Kathmandu|in Kathmandu or Pokhara|before the first day and after the last day of the tour)\b/i.test(t)) return t;
      return t.replace(/\.?$/, `${NIGHTS_NOTE}.`);
    }, "excluded");
    if (!excItems.some((i) => /add-on/i.test(plain(i)) && /hotel nights?|accommodation/i.test(plain(i)))) {
      excItems.push(li(NIGHTS_EXCLUSION));
      changes.push(`excluded + "${NIGHTS_EXCLUSION}"`);
    }
  }

  if (has(FLIGHT_TITLE) && has(BUS_TITLE)) {
    excItems = rewrite(excItems, (t) => (/^Travel to and from Pokhara\.?$/i.test(t) ? POKHARA_EXCLUSION : t), "excluded");
    if (!excItems.some((i) => /(?:travel|transport|flight|bus|journey)[^.]*Pokhara/i.test(plain(i)))) {
      excItems.push(li(POKHARA_EXCLUSION));
      changes.push(`excluded + "${POKHARA_EXCLUSION}"`);
    }
  }

  if (has("Sleeping Bag Hire")) {
    excItems = rewrite(excItems, (t) => (/^Sleeping bag hire\.?$/i.test(t) ? "Sleeping bag hire (available as an add-on)." : t), "excluded");
  }
  if (has("Photo and Video Package")) {
    excItems = rewrite(excItems, (t) => (/^Photo and video package\.?$/i.test(t) ? "Photo and video package (available as an add-on)." : t), "excluded");
  }
  if ([...titles].some((t) => /^Private Jeep /.test(t))) {
    incItems = rewrite(incItems, (t) => JEEP_INCLUSIONS[t] ?? t, "included");
  }

  const nextInclusions = `<ul>${incItems.join("")}</ul>`;
  const nextExclusions = `<ul>${excItems.join("")}</ul>`;
  // A list that was only re-wrapped (split lists merged, empty paragraphs and
  // stray headings dropped) is still worth saving.
  const merged = (exclusions.match(/<ul/g) ?? []).length > 1 || (inclusions.match(/<ul/g) ?? []).length > 1;
  if (merged) changes.push("split lists merged into one");
  if (/<h[2-4]/i.test(inclusions) || /<h[2-4]/i.test(exclusions)) changes.push("heading inside the list removed");
  return {
    inclusions: nextInclusions !== inclusions && (changes.length > 0) ? nextInclusions : inclusions,
    exclusions: nextExclusions !== exclusions && (changes.length > 0) ? nextExclusions : exclusions,
    changes,
  };
}

/** "form Kathmandu" and the like in add-on descriptions. */
function fixAddonText(addons: Addon[]): { addons: Addon[]; changed: boolean } {
  let changed = false;
  const next = addons.map((a) => {
    if (!a.description) return a;
    let d = a.description.replace(/\bform (Kathmandu|Machha Khola|Dharapani)\b/g, "from $1").replace(/ {2,}/g, " ").trim();
    if (d && !/[.!?)]$/.test(d)) d += ".";
    if (d === a.description) return a;
    changed = true;
    return { ...a, description: d };
  });
  return { addons: next, changed };
}

const GROUP_NOTE =
  " Larger parties, such as clubs, schools or families travelling together, can still book: we split them into separate walking groups of up to twelve, each with its own guide, which is why the price table runs beyond twelve people.";

/** The trek renamed to match its URL, and the old names it went by in its own text. */
const MARDI_SLUG = "mardi-himal-trek-with-annapurna-base-camp";
const MARDI_TITLE = "Mardi Himal Trek with Annapurna Base Camp";
const MARDI_OLD = ["Annapurna Base Camp Trek with Mardi Himal Trek", "Annapurna Base Camp with Mardi Himal Trek"];

async function trips() {
  console.log("\n# Trips: inclusions, exclusions, add-ons, summaries, group FAQs");
  const all = await prisma.trek.findMany({
    where: { status: "published" },
    select: {
      id: true, slug: true, title: true, metaTitle: true, metaDescription: true, overview: true,
      inclusions: true, exclusions: true, addons: true, sectionData: true,
      faqs: { select: { id: true, question: true, answer: true } },
    },
  });
  const tripBackup: unknown[] = [];
  for (const t of all) {
    const data: Record<string, string> = {};
    const faqUpdates: { id: string; answer: string; question: string }[] = [];
    let addons: Addon[] = [];
    try {
      addons = JSON.parse(t.addons || "[]");
    } catch {
      problems.push(`${t.slug}: add-ons are not valid JSON`);
    }

    const lists = fixLists(t.slug, t.inclusions, t.exclusions, addons);
    if (lists && lists.changes.length > 0) {
      if (lists.inclusions !== t.inclusions) data.inclusions = lists.inclusions;
      if (lists.exclusions !== t.exclusions) data.exclusions = lists.exclusions;
      if (data.inclusions || data.exclusions) {
        console.log(`  ${t.slug}`);
        for (const c of lists.changes) console.log(`      ${short(c)}`);
        bump("trips with in/ex changes");
      }
    }

    const text = fixAddonText(addons);
    if (text.changed) {
      data.addons = JSON.stringify(text.addons);
      console.log(`  ${t.slug}: add-on text tidied (typos, spacing)`);
      bump("add-on texts tidied");
    }

    // The summary above the lists: cleared everywhere.
    try {
      const sd = JSON.parse(t.sectionData || "{}");
      if (sd?.inEx?.description) {
        sd.inEx.description = "";
        data.sectionData = JSON.stringify(sd);
        bump("in/ex summaries cleared");
      }
    } catch {
      problems.push(`${t.slug}: sectionData is not valid JSON`);
    }

    for (const f of t.faqs) {
      if (/capped at twelve trekkers/i.test(f.answer) && !f.answer.includes("separate walking groups")) {
        const answer = `${f.answer.trim()}${GROUP_NOTE}`;
        faqUpdates.push({ id: f.id, answer, question: f.question });
        note(`${t.slug} FAQ "${f.question}"`, f.answer.slice(-80), GROUP_NOTE.trim());
        bump("group-size FAQs explained");
      }
    }

    if (t.slug === MARDI_SLUG) {
      const rename = (s: string) => MARDI_OLD.reduce((acc, old) => acc.split(old).join(MARDI_TITLE), s);
      if (t.title !== MARDI_TITLE) {
        note(`${t.slug} title`, t.title, MARDI_TITLE);
        data.title = MARDI_TITLE;
      }
      for (const field of ["metaTitle", "metaDescription", "overview"] as const) {
        const v = t[field];
        if (v && rename(v) !== v) {
          note(`${t.slug} ${field}`, v, rename(v));
          data[field] = rename(v);
        }
      }
      for (const f of t.faqs) {
        const q = rename(f.question);
        const existing = faqUpdates.find((u) => u.id === f.id);
        const a = rename(existing?.answer ?? f.answer);
        if (q !== f.question || a !== (existing?.answer ?? f.answer)) {
          if (existing) {
            existing.answer = a;
            existing.question = q;
          } else faqUpdates.push({ id: f.id, question: q, answer: a });
          note(`${t.slug} FAQ`, f.question, q);
        }
      }
      if (data.title || faqUpdates.length > 0) bump("trip renamed to match its URL");
    }

    if (Object.keys(data).length === 0 && faqUpdates.length === 0) continue;
    tripBackup.push({
      id: t.id, slug: t.slug,
      before: Object.fromEntries(Object.keys(data).map((k) => [k, (t as Record<string, unknown>)[k]])),
      faqs: faqUpdates.map((u) => t.faqs.find((f) => f.id === u.id)),
    });
    if (APPLY) {
      if (Object.keys(data).length > 0) await prisma.trek.update({ where: { id: t.id }, data });
      for (const u of faqUpdates) await prisma.trekFaq.update({ where: { id: u.id }, data: { question: u.question, answer: u.answer } });
    }
  }
  backup.trips = tripBackup;
}

/* ------------------------------------------------------------------ */
/* 4. Site settings, home page, author, categories                     */
/* ------------------------------------------------------------------ */

const AUTHOR_PHOTO = "footer/representative/ae0xc6cz8fyrdyxzrlga";
const AUTHOR_BIO =
  "<p>Bishow Devkota founded Green Compass Treks in Lakeside, Pokhara, and still guides on the trail rather than running the company from a desk. " +
  "Bishow has spent three years leading treks across the Annapurna region and beyond: the <a href=\"/treks/mardi-himal-trek\">Mardi Himal trek</a>, " +
  "the <a href=\"/treks/annapurna-base-camp-trek\">Annapurna Base Camp trek</a>, the <a href=\"/treks/poonhill-trek\">Poon Hill trek</a> and the quieter " +
  "<a href=\"/treks/khopra-danda-trek\">Khopra Danda trek</a> are the routes Bishow knows best. On the longer and higher itineraries the company sends its " +
  "senior guide, <a href=\"/about/team/bhakti-ram-devkota\">Bhakti Ram Devkota</a>, who has more than twenty years in the Himalaya.</p>" +
  "<p>The planning guides on this blog come out of that work: the permit counters, the teahouse dining rooms, the pass days, and the questions guests ask before they book. " +
  "Each article answers one real planning question (when to go, what it costs, how hard it is, which route fits the time you have) and is checked against the trips the company actually runs. " +
  "Where an article quotes a rule or a fee, it links to the office that sets it, such as the <a href=\"https://tourism.gov.np/\" rel=\"noopener\" target=\"_blank\">Department of Tourism</a>, " +
  "the <a href=\"https://ntb.gov.np/\" rel=\"noopener\" target=\"_blank\">Nepal Tourism Board</a> or <a href=\"https://www.taan.org.np/\" rel=\"noopener\" target=\"_blank\">TAAN</a>.</p>" +
  "<p>More about Bishow and the rest of the team is on <a href=\"/about/team/bishow-devkota\">Bishow's team page</a>. If something here is out of date, or you want advice on a specific itinerary, " +
  "<a href=\"/contact\">get in touch</a>: the team replies within 24 hours.</p>";
const AUTHOR_ROLE = "Founder & Guide, Green Compass Treks";

const HOME_SEO_TITLE = "Nepal Trekking Company in Pokhara | Green Compass Treks";
const HOME_SEO_DESCRIPTION =
  "Nepal trekking company in Lakeside, Pokhara: guided treks in Annapurna, Everest, Langtang and Manaslu, with licensed guides, small groups and fair prices.";

/** Each of the home page's repeated phrases, kept where it says most and reworded elsewhere. */
const WHY_TITLES: Record<string, string> = {
  "Independent & Licensed": "Licensed in Our Own Name",
  "Cost-Effective Packages": "No Agent's Margin",
  "Nepali-Owned, Pokhara-Based": "Based in Lakeside, Pokhara",
};
const WHY_DESCRIPTIONS: Record<string, string> = {
  "An independent company, registered with the Government of Nepal and licensed by NTB and TAAN in its own name.":
    "Registered with the Government of Nepal and licensed by the Nepal Tourism Board and TAAN in the company's own name.",
};
const ABOUT_CONTENT: Record<string, { title?: string; description?: string }> = {
  "Who We Are": {
    description:
      "A trekking and tour operator in Lakeside, Pokhara, owned and run by the people who guide. We lead treks, peak climbs and cultural tours across 11 Himalayan regions.",
  },
  "Cost-Effective, Done Properly": {
    title: "Priced Up Front",
    description:
      "No chain of agents sits between you and your guide, so the saving comes out of the middlemen, not your guide's wage. Everything is priced before you book; 10% holds your place.",
  },
};
const FAQ_ANSWERS: Record<string, [string, string]> = {
  "Who are Green Compass Treks?": [
    "Green Compass Treks is an independent, Nepali-owned trekking and tour operator based in Lakeside, Pokhara.",
    "Green Compass Treks is a trekking and tour operator based in Lakeside, Pokhara.",
  ],
};

/**
 * Article descriptions longer than the 160 characters a page prints (lib/seo.ts
 * seoDescription clips them with "…"): the same sentence, shortened.
 */
const BLOG_DESCRIPTIONS: Record<string, [string, string]> = {
  "nepal-trekking-permits-explained": [
    "Which permits you need for every trekking region in Nepal, what they cost, where they are issued, and which ones require a registered agency and a licensed guide.",
    "Which permits each trekking region in Nepal needs, what they cost, where they are issued, and which require a registered agency and a licensed guide.",
  ],
  "nepal-trekking-packing-list": [
    "A complete Nepal trekking packing list organised by altitude band, with weight limits, footwear advice, first aid, and what is worth buying or hiring in Kathmandu.",
    "A Nepal trekking packing list organised by altitude band, with weight limits, footwear advice, first aid, and what is worth buying or hiring in Kathmandu.",
  ],
  "nepal-trek-difficulty-grades-explained": [
    "What easy, moderate, challenging, difficult and extreme mean on a Nepal trek — daily hours, altitude, terrain and remoteness, with example routes for each grade.",
    "What easy, moderate, challenging, difficult and extreme mean on a Nepal trek: daily hours, altitude, terrain and remoteness, with example routes per grade.",
  ],
  "guides-and-porters-in-nepal-rules-and-costs": [
    "Nepal's mandatory guide rule explained, plus what guides and porters actually do, daily rates, weight limits, insurance, tipping conventions and trail etiquette.",
    "Nepal's mandatory guide rule explained, plus what guides and porters do, daily rates, weight limits, insurance, tipping conventions and trail etiquette.",
  ],
  "monsoon-trekking-in-nepal-where-to-go": [
    "The rain-shadow regions that stay dry through Nepal's monsoon — Upper Mustang, Dolpo, Nar Phu and upper Manang — plus the travel risks and non-trekking alternatives.",
    "The rain-shadow regions that stay dry in Nepal's monsoon (Upper Mustang, Dolpo, Nar Phu and upper Manang), plus the travel risks and non-trekking options.",
  ],
  "solo-female-trekking-in-nepal": [
    "Honest practical advice for women trekking alone in Nepal — the guide requirement, female guides, lodge arrangements, periods at altitude, clothing and route choice.",
    "Advice for women trekking alone in Nepal: the guide requirement, female guides, lodge arrangements, periods at altitude, clothing and route choice.",
  ],
  "how-hard-is-the-everest-base-camp-trek": [
    "What is genuinely difficult about the Everest Base Camp trek, what is easier than expected, the hardest days ranked, and a practical test of whether you are ready.",
    "What is genuinely hard about the Everest Base Camp trek, what is easier than expected, the toughest days ranked, and a test of whether you are ready.",
  ],
  "tengboche-monastery-and-sherpa-culture": [
    "Tengboche monastery at 3,956 m — its history, how to attend a puja respectfully, the Mani Rimdu festival, and the Sherpa Buddhist landscape along the Everest trail.",
    "Tengboche monastery at 3,956 m: its history, how to attend a puja respectfully, the Mani Rimdu festival, and Sherpa Buddhist sites on the Everest trail.",
  ],
  "short-treks-from-pokhara": [
    "Every short trek from Pokhara compared — Poon Hill, Mardi Himal, Annapurna Base Camp, Khopra, Mohare and Mustang — by days, altitude and what each one gives you.",
    "Short treks from Pokhara compared (Poon Hill, Mardi Himal, Annapurna Base Camp, Khopra, Mohare and Mustang) by days, altitude and what each gives you.",
  ],
  "mardi-himal-vs-poon-hill-vs-annapurna-base-camp": [
    "The three most popular Annapurna treks compared on days, altitude, difficulty, crowds, cost and scenery — with a clear recommendation for each kind of traveller.",
    "The three most popular Annapurna treks compared on days, altitude, difficulty, crowds, cost and scenery, with a clear pick for each kind of traveller.",
  ],
  "restricted-area-trekking-permits-in-nepal": [
    "Every restricted trekking region in Nepal with current permit fees, the two-trekker and licensed-guide rules, the Immigration timeline, and which trek is best value.",
    "Nepal's restricted trekking regions with current permit fees, the two-trekker and licensed-guide rules, the Immigration timeline, and the best-value treks.",
  ],
  "manaslu-vs-annapurna-circuit": [
    "Two fifteen-day Himalayan circuits compared on roads, crowds, permits, lodges, culture, cost and difficulty — with a clear recommendation for each kind of trekker.",
    "Two fifteen-day Himalayan circuits compared on roads, crowds, permits, lodges, culture, cost and difficulty, with a clear pick for each kind of trekker.",
  ],
  "off-the-beaten-path-treks-in-nepal": [
    "Fifteen quiet Nepali treks ranked by remoteness — from community ridges in Annapurna to Upper Dolpo and Api Himal — with honest notes on what you trade for solitude.",
    "Fifteen quiet Nepali treks ranked by remoteness, from community ridges in Annapurna to Upper Dolpo and Api Himal, and what you trade for solitude.",
  ],
  "nepal-festival-calendar": [
    "Nepal's festivals month by month — Dashain, Tihar, Indra Jatra, Holi, Tiji, Mani Rimdu and more — with their effect on permits, transport and trekking itineraries.",
    "Nepal's festivals month by month (Dashain, Tihar, Indra Jatra, Holi, Tiji, Mani Rimdu and more) and their effect on permits, transport and trek plans.",
  ],
  "bhaktapur-travel-guide": [
    "A guide to Bhaktapur — the four squares, Nyatapola, the Golden Gate, the pottery quarter, juju dhau, earthquake restoration, and why it deserves more than a morning.",
    "Bhaktapur guide: the four squares, Nyatapola, the Golden Gate, the pottery quarter, juju dhau, earthquake restoration, and why it deserves a full day.",
  ],
  "chitwan-national-park-guide": [
    "A guide to Chitwan National Park — one-horned rhino, Bengal tigers, jeep safaris and dawn canoe trips, the elephant riding question, and the best months to visit.",
    "Chitwan National Park guide: one-horned rhino, Bengal tigers, jeep safaris and dawn canoe trips, the elephant riding question, and the best months to go.",
  ],
  "first-time-trekking-in-nepal-what-to-know": [
    "Practical advice for a first Nepal trek — pace, altitude, cold lodges, cash, connectivity, cultural etiquette, and the expectations worth adjusting before you fly.",
    "Practical advice for a first Nepal trek: pace, altitude, cold lodges, cash, connectivity, etiquette, and the expectations worth adjusting before you fly.",
  ],
  "bird-watching-in-nepal-guide": [
    "Nepal's birding explained — the best sites by habitat from Koshi Tappu to the Khumbu, the spiny babbler and Himalayan pheasants, vulture recovery, and when to go.",
    "Nepal's birding explained: the best sites by habitat from Koshi Tappu to the Khumbu, the spiny babbler, Himalayan pheasants, vultures and when to go.",
  ],
  "bungee-and-zip-flyer-in-nepal": [
    "Nepal's bungee and zipline sites compared — the 228 m Kushma jump, the Bhote Koshi bridge, the Pokhara Zip Flyer at 120 km/h — with restrictions and safety notes.",
    "Nepal's bungee and zipline sites compared: the 228 m Kushma jump, the Bhote Koshi bridge and the Pokhara Zip Flyer at 120 km/h, with safety notes.",
  ],
  "staying-warm-on-a-winter-trek-in-nepal": [
    "How cold Nepal's trails get in winter, how to layer and sleep warm in unheated lodges, what sleeping bag ratings mean, and how to spot frostbite and hypothermia.",
    "How cold Nepal's trails get in winter, how to layer and sleep warm in unheated lodges, what sleeping bag ratings mean, and how to spot frostbite.",
  ],
  "nepal-adventure-activities-for-non-trekkers": [
    "Everything Nepal offers without a two-week walk — paragliding, rafting, bungee, ziplining, safaris, mountain flights and helicopter landings — compared and combined.",
    "What Nepal offers without a two-week walk: paragliding, rafting, bungee, ziplining, safaris, mountain flights and helicopter landings, compared.",
  ],
  "drinking-water-while-trekking-in-nepal": [
    "Tablets, filters, UV pens, boiled and bottled water compared for Nepal treks — on safety, cost, weight and environmental impact, plus how much to drink at altitude.",
    "Tablets, filters, UV pens, boiled and bottled water compared for Nepal treks on safety, cost, weight and waste, plus how much to drink at altitude.",
  ],
  "trekking-first-aid-kit-for-nepal": [
    "The complete personal medical kit for a Nepal trek, with quantities: painkillers, stomach remedies, blister care and prescriptions, adjusted by route and season.",
    "The personal medical kit for a Nepal trek, with quantities: painkillers, stomach remedies, blister care and prescriptions, adjusted by route and season.",
  ],
  "pre-trek-medical-check-up-for-nepal": [
    "How to prepare for a medical check-up before a Nepal trek: who needs one, what to tell your doctor, ten questions to ask, useful tests, and dental and foot checks.",
    "Preparing for a check-up before a Nepal trek: who needs one, what to tell your doctor, ten questions to ask, useful tests, and dental and foot checks.",
  ],
  "illness-after-a-nepal-trek-symptoms-not-to-ignore": [
    "Symptoms to take seriously after a Nepal trek: fever, persistent diarrhoea, cough, a swollen calf and more, with incubation periods and what to tell your doctor.",
    "Symptoms to take seriously after a Nepal trek: fever, lasting diarrhoea, cough, a swollen calf and more, with incubation periods and what to tell a doctor.",
  ],
  "cyclone-arnab-over-nepal-trekking-open-november-2026": [
    "Cyclone Arnab's rain and snow are clearing in Nepal from 31 October 2026. We are open: Annapurna Base Camp, Everest Base Camp, Annapurna Circuit, Manaslu and more.",
    "Cyclone Arnab's rain and snow are clearing in Nepal from 31 October 2026. Treks are running: Annapurna Base Camp, Everest Base Camp, Manaslu and more.",
  ],
  "planning-a-spring-2027-trek-in-nepal": [
    "Planning a spring 2027 trek in Nepal: March, April or May compared, the best spring treks, Holi, New Year and Tiji dates, and a timeline from booking to departure.",
    "Planning a spring 2027 trek in Nepal: March, April or May compared, the best spring treks, Holi, New Year and Tiji dates, and a booking timeline.",
  ],
  "how-to-choose-a-trekking-company-in-nepal": [
    "15 questions to ask a Nepal trekking company before you book: licences and TAAN, guides, porter welfare, acclimatisation, rescue, inclusions, price and red flags.",
    "15 questions to ask a Nepal trekking company before you book: licences, guides, porter welfare, acclimatisation, rescue, inclusions, price and red flags.",
  ],
};

const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  treks: "Guided treks in Nepal: Everest Base Camp, Annapurna, Langtang, Manaslu, Mustang and Dolpo, with day-by-day itineraries, group prices and departure dates.",
  tours: "Nepal tour packages: Kathmandu and Pokhara day tours, pilgrimages, village stays, jungle safaris and helicopter flights, with prices and itineraries.",
  climbing: "Peak climbing in Nepal: Island, Mera, Lobuche and the Chulus, plus expeditions to Ama Dablam, Manaslu and Everest, with grades and day-by-day plans.",
  activities: "Things to do in Nepal: rafting on nine rivers, jungle safaris in Chitwan and Bardia, paragliding, bungee jumping, mountain flights and bird watching.",
};

function mapWhy(items: { icon?: string; title: string; description: string }[], where: string) {
  return items.map((item) => {
    const title = WHY_TITLES[item.title] ?? item.title;
    const description = WHY_DESCRIPTIONS[item.description] ?? item.description;
    if (title !== item.title) note(`${where} "${item.title}"`, item.title, title);
    if (description !== item.description) note(`${where} "${item.title}" text`, item.description, description);
    return { ...item, title, description };
  });
}
function mapAbout(items: { title: string; description: string }[], where: string) {
  return items.map((item) => {
    const change = ABOUT_CONTENT[item.title];
    if (!change) return item;
    const next = { ...item, ...change };
    if (next.title !== item.title || next.description !== item.description) note(`${where} "${item.title}"`, item.description, next.description);
    return next;
  });
}
function mapFaqs(items: { question: string; answer: string }[], where: string) {
  return items.map((item) => {
    const change = FAQ_ANSWERS[item.question];
    if (!change) return item;
    return { ...item, answer: swap(`${where} "${item.question}"`, item.answer, change[0], change[1]) };
  });
}

async function settings() {
  console.log("\n# Site settings, home page, author, categories");
  const site = await prisma.siteSetting.findUnique({ where: { id: "site-settings" } });
  const home = await prisma.homePageSettings.findUnique({ where: { id: "home-settings" } });
  if (!site || !home) throw new Error("site or home settings missing");
  backup.siteSetting = { topBarContent: site.topBarContent, pageContent: site.pageContent };
  backup.homePageSettings = { whyChooseUsItems: home.whyChooseUsItems, homeAboutContent: home.homeAboutContent, faqItems: home.faqItems };

  // Header bar typo.
  const topBar = swap("header bar", site.topBarContent ?? "", "Whatshapp :", "WhatsApp:");

  // Page content (home SEO and About block).
  const before = JSON.parse(site.pageContent || "{}");
  const after = JSON.parse(site.pageContent || "{}");
  const seo = after.home?.seo ?? {};
  if (seo.title !== HOME_SEO_TITLE) note("home title", seo.title, HOME_SEO_TITLE);
  if (seo.description !== HOME_SEO_DESCRIPTION) note("home description", seo.description, HOME_SEO_DESCRIPTION);
  after.home.seo = { ...seo, title: HOME_SEO_TITLE, description: HOME_SEO_DESCRIPTION, keywords: "" };
  if (Array.isArray(after.home.whyChooseUs?.items)) after.home.whyChooseUs.items = mapWhy(after.home.whyChooseUs.items, "pageContent why-us");
  if (Array.isArray(after.home.aboutUs?.content)) after.home.aboutUs.content = mapAbout(after.home.aboutUs.content, "pageContent about block");
  // The keywords meta tag is gone from every page; its stored values go too.
  for (const section of ["about", "contact", "blog"]) if (after[section]?.seo?.keywords) after[section].seo.keywords = "";
  stampChangedSections(before, after);
  const pageContent = JSON.stringify(after);

  // Home page settings (the same blocks, as the home page reads them).
  const why = mapWhy(JSON.parse(home.whyChooseUsItems || "[]"), "home why-us");
  const about = mapAbout(JSON.parse(home.homeAboutContent || "[]"), "home about block");
  const faqs = mapFaqs(JSON.parse(home.faqItems || "[]"), "home FAQ");

  if (APPLY) {
    await prisma.siteSetting.update({ where: { id: "site-settings" }, data: { topBarContent: topBar, pageContent, defaultKeywords: null } });
    await prisma.homePageSettings.update({
      where: { id: "home-settings" },
      data: { whyChooseUsItems: JSON.stringify(why), homeAboutContent: JSON.stringify(about), faqItems: JSON.stringify(faqs) },
    });
  }

  // Author.
  const author = await prisma.author.findUnique({ where: { slug: "bishow" } });
  if (author) {
    backup.author = author;
    if (author.name !== "Bishow Devkota") note("author name", author.name, "Bishow Devkota");
    if (author.avatar !== AUTHOR_PHOTO) note("author photo", author.avatar, AUTHOR_PHOTO);
    if (author.bio !== AUTHOR_BIO) note("author bio", author.bio, AUTHOR_BIO);
    if (author.role !== AUTHOR_ROLE) note("author role", author.role, AUTHOR_ROLE);
    const posts = await prisma.blogPost.count({ where: { authorSlug: "bishow", author: { not: "Bishow Devkota" } } });
    console.log(`  blog bylines "Bishow" → "Bishow Devkota": ${posts}`);
    bump("bylines updated", posts);
    if (APPLY) {
      await prisma.author.update({ where: { id: author.id }, data: { name: "Bishow Devkota", avatar: AUTHOR_PHOTO, bio: AUTHOR_BIO, role: AUTHOR_ROLE } });
      // updatedAt is left alone: a byline is not an edit to the article.
      await prisma.$executeRaw`UPDATE blog_posts SET author = 'Bishow Devkota' WHERE "authorSlug" = 'bishow' AND author <> 'Bishow Devkota'`;
    }
  } else problems.push("author bishow not found");

  const team = await prisma.teamMember.findUnique({ where: { slug: "bishow-devkota" } });
  if (team && !team.image) {
    note("team photo for Bishow Devkota", null, AUTHOR_PHOTO);
    if (APPLY) await prisma.teamMember.update({ where: { id: team.id }, data: { image: AUTHOR_PHOTO } });
  }

  // Category descriptions.
  const cats = await prisma.category.findMany({ where: { slug: { in: Object.keys(CATEGORY_DESCRIPTIONS) } } });
  backup.categories = cats.map(({ id, slug, metaDescription }) => ({ id, slug, metaDescription }));
  for (const c of cats) {
    const next = CATEGORY_DESCRIPTIONS[c.slug];
    if (next.length > 155) problems.push(`${c.slug} description is ${next.length} characters`);
    if (c.metaDescription === next) continue;
    note(`/${c.slug} meta description (${c.metaDescription?.length} → ${next.length})`, c.metaDescription, next);
    if (APPLY) await prisma.category.update({ where: { id: c.id }, data: { metaDescription: next } });
  }

  // Blog descriptions that run past what a result shows.
  const posts = await prisma.blogPost.findMany({ where: { status: { in: ["published", "scheduled"] } }, select: { id: true, slug: true, metaDescription: true } });
  const blogBackup: unknown[] = [];
  for (const p of posts) {
    const change = BLOG_DESCRIPTIONS[p.slug];
    if (change) {
      if (change[1].length > 155) problems.push(`blog ${p.slug}: new description is ${change[1].length} characters`);
      if (p.metaDescription === change[0]) {
        note(`blog ${p.slug} description (${change[0].length} → ${change[1].length})`, change[0], change[1]);
        blogBackup.push({ id: p.id, slug: p.slug, metaDescription: p.metaDescription });
        bump("blog descriptions shortened");
        // Raw SQL so updatedAt — the article's "last updated" — is left alone.
        if (APPLY) await prisma.$executeRaw`UPDATE blog_posts SET "metaDescription" = ${change[1]} WHERE id = ${p.id}`;
        continue;
      }
      if (p.metaDescription !== change[1]) problems.push(`blog ${p.slug}: description was edited since — left as it is`);
    }
    if ((p.metaDescription?.length ?? 0) > 160) problems.push(`blog ${p.slug}: description is ${p.metaDescription!.length} characters`);
  }
  backup.blogDescriptions = blogBackup;
}

/* ------------------------------------------------------------------ */
/* 5. FAQs that only repeat the itinerary                              */
/* ------------------------------------------------------------------ */

/**
 * "Where does X start and finish?" answered by quoting the first and last day
 * titles of the itinerary on the same page. The facts box now gives the start
 * and end ("Start / End"), so the question added nothing a reader or a search
 * engine had not already read twice.
 */
async function itineraryFaqs() {
  console.log("\n# FAQs that repeat the itinerary");
  const faqs = await prisma.trekFaq.findMany({
    where: { question: { startsWith: "Where does " }, answer: { contains: 'Day 1 is "' } },
    select: { id: true, trekId: true, question: true, answer: true },
  });
  const repeats = faqs.filter((f) => /start and finish\?$/.test(f.question) && /^It starts and finishes in |^It starts in /.test(f.answer));
  console.log(`  to delete: ${repeats.length}`);
  backup.itineraryFaqs = repeats;
  bump("itinerary-repeating FAQs deleted", repeats.length);
  if (APPLY && repeats.length > 0) await prisma.trekFaq.deleteMany({ where: { id: { in: repeats.map((f) => f.id) } } });
}

/* ------------------------------------------------------------------ */

async function main() {
  console.log(APPLY ? "APPLYING changes" : "DRY RUN (pass --apply to write)");
  await reviews();
  await trips();
  await settings();
  await itineraryFaqs();
  console.log("\n# Summary");
  for (const [k, v] of Object.entries(counts)) console.log(`  ${k}: ${v}`);
  if (problems.length) {
    console.log("\n# Not changed — check by hand");
    for (const p of problems) console.log(`  ! ${p}`);
  }
  if (APPLY) {
    mkdirSync(BACKUP_DIR, { recursive: true });
    const file = `${BACKUP_DIR}seo-audit-2026-12-03-${STAMP}.json`;
    writeFileSync(file, JSON.stringify(backup));
    console.log(`\nSaved. Before-values: ${file}`);
    console.log("Refresh the caches: npx tsx scripts/refresh-site-cache.mts --revalidate-url https://marditreks.com");
  }
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.stack : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
