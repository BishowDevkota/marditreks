/**
 * SEO pass over the trip pages, 2026-12-05.
 *
 *   - Meta descriptions over 160 characters rewritten to fit (Google cuts the
 *     snippet at about 155–160, which dropped each trip's length and grade).
 *   - Meta descriptions saved cut off mid-sentence ("…") completed.
 *   - "a"/"an" before a number of days corrected ("An 14-day" → "A 14-day",
 *     "a 11-day" → "an 11-day") in meta descriptions, overviews and section
 *     descriptions.
 *   - One meta title that ended in "| Price".
 *   - The blog index's meta description (104 characters, written when the
 *     site sold one trek) widened to the whole blog.
 *   - The footer's Google and Tripadvisor badges, and the Travelers' Choice
 *     badge, linked to the company's listings. These feed the Organization's
 *     `sameAs` and the review links on the home and trip pages
 *     (lib/review-profiles.ts).
 *
 * Before-values go to scripts/.backups/. Afterwards run
 * scripts/refresh-site-cache.mts so the site stops serving the old copy.
 *
 *   npx tsx scripts/apply-seo-audit-2026-12-05.mts --dry-run
 *   npx tsx scripts/apply-seo-audit-2026-12-05.mts
 */
import "dotenv/config";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { prisma } from "@/lib/prisma";

const DRY_RUN = process.argv.includes("--dry-run");
const BACKUP_DIR = fileURLToPath(new URL("./.backups/", import.meta.url));

const TRIPADVISOR =
  "https://www.tripadvisor.com/Attraction_Review-g293891-d34852813-Reviews-Green_Compass_Treks-Pokhara_Gandaki_Zone_Western_Region.html";
// Where the owner's share link (share.google/0Nkb7QfEqvZFQiVyX) leads: the
// Business Profile's Knowledge Graph entity, which does not change.
const GOOGLE = "https://www.google.com/search?q=Green+Compass+Treks&kgmid=/g/11zxhzhh8g";

/** New meta descriptions, by trip slug. */
const DESCRIPTIONS: Record<string, string> = {
  "abi-peak-climbing":
    "Climb Abi Peak (6,097 m) above the sacred Damodar Kunda lakes on a 24-day PD expedition through restricted Upper Mustang and Lo Manthang.",
  "ama-dablam-expedition":
    "Climb Ama Dablam (6,812 m) by the south-west ridge on a 30-day expedition with two acclimatisation rotations, three reserve days and one Sherpa per climber.",
  "ama-dablam-expedition-with-helicopter-return":
    "Climb Ama Dablam on a 28-day expedition with two rotations and three reserve days, then fly from base camp to Kathmandu by helicopter. No Lukla flight risk.",
  "annapurna-expedition":
    "Climb Annapurna I (8,091 m) by the north face on a 44-day expedition with two rotations, a 1:1 Sherpa, seven bottles of oxygen and five reserve days.",
  "annapurna-south-expedition":
    "Climb Annapurna South (7,219 m), the peak that closes the Annapurna Sanctuary, on a 30-day grade D expedition with three camps and one Sherpa per climber.",
  "api-himal-expedition":
    "Climb Api (7,132 m), the highest mountain in far-western Nepal, on a 32-day grade D expedition with three camps and rope fixed by our own team.",
  "baruntse-expedition":
    "Climb Baruntse (7,129 m) by the south-east ridge on a 34-day expedition through the Hongu valley, with two camps, a rotation and one Sherpa per climber.",
  "baruntse-expedition-with-mera-peak-climbing":
    "Climb Mera Peak (6,476 m) to acclimatise, then Baruntse (7,129 m), on a 35-day expedition through the Hinku and Hongu valleys with one Sherpa per climber.",
  "bokta-peak-climbing":
    "Climb Bokta (6,143 m) above the Yalung glacier on Kanchenjunga's southern rim: a 24-day PD+ expedition with a tented base camp and full Sherpa support.",
  "chamlang-expedition":
    "Climb Chamlang (7,321 m), one of Nepal's least-climbed 7,000 m peaks, on a 33-day grade D expedition up the Barun valley with one Sherpa per climber.",
  "cholatse-expedition":
    "Climb Cholatse (6,440 m) by the south-west ridge on a 24-day grade D expedition with two high camps, an acclimatisation rotation and one Sherpa per climber.",
  "chulu-east-peak-climbing":
    "Climb Chulu East (6,584 m), the highest Chulu peak, by its AD- north-east ridge above Manang, then cross the Thorong La. 19 days with full acclimatisation.",
  "chulu-far-east-climbing":
    "Climb Chulu Far East (6,059 m) above Manang, the easiest of the three Chulu peaks and a fine first 6,000 m summit: 16 days, PD grade, Annapurna Circuit.",
  "chulu-west-peak-climbing":
    "Climb Chulu West (6,419 m) above Manang, a PD+ glacier route with views across the Annapurnas, then cross the Thorong La. 19 days on the Annapurna Circuit.",
  "dhampus-peak-climbing":
    "Climb Dhampus Peak (6,012 m) on the rim of Hidden Valley behind Dhaulagiri: a 16-day PD snow route via Pokhara and Jomsom with a huge summit panorama.",
  "dorje-lakpa-expedition":
    "Climb Dorje Lakpa (6,966 m) above the upper Langtang valley: a 28-day grade D expedition with a corniced ridge, three camps and one Sherpa per climber.",
  "everest-expedition":
    "Climb Everest (8,849 m) by the South Col route on a 51-day expedition with two rotations, a 1:1 Sherpa, seven bottles of oxygen and four reserve days.",
  "gangapurna-expedition":
    "Climb Gangapurna (7,455 m), the mountain above Manang, on a 29-day grade D expedition with three camps, 50–55° ice and one Sherpa per climber.",
  "himlung-himal-expedition":
    "Climb Himlung Himal (7,126 m) in the restricted Nar Phu valleys, the classic step to an 8,000 m peak: 29 days, three camps and one Sherpa per climber.",
  "island-mera-peak-climbing-with-gokyo-ebc":
    "Climb Mera Peak and Island Peak across the Amphu Lapcha, then trek to Everest Base Camp and over the Cho La to Gokyo: 31 days, two summits, two passes.",
  "island-peak-climbing":
    "Climb Island Peak (Imja Tse, 6,189 m) in 18 days via Namche and the Imja valley, with a licensed guide, Sherpa support, glacier training and a spare day.",
  "island-peak-climbing-from-chhukung":
    "Climb Island Peak from Chhukung in 14 days: lodge-based to 4,730 m, one high camp night, full Khumbu acclimatisation and glacier training, at a lower cost.",
  "island-peak-climbing-with-helicopter-return":
    "Climb Island Peak in 15 days, then fly by helicopter from Chhukung to Kathmandu. Glacier training, a reserve day and three days saved on the descent.",
  "jugal-himal-gyalzen-peak-climbing":
    "Climb Gyalzen Peak (6,151 m) in the Jugal Himal above the Panch Pokhari lakes, 80 km from Kathmandu: a 19-day AD- route with full camping support.",
  "kang-guru-expedition":
    "Climb Kang Guru (6,981 m) above Nar in the restricted Nar Phu valleys, one of Nepal's least-climbed peaks: 28 days, grade D, one Sherpa per climber.",
  "kanjirowa-expedition":
    "Climb Kanjirowa (6,883 m), the highest peak of the Kanjiroba Himal in Dolpo, on a 28-day grade D expedition past Phoksundo Lake with three camps.",
  "kusum-kanguru-peak-climbing":
    "Climb Kusum Kanguru (6,367 m), the hardest trekking peak in Nepal at grade D: 17 days, two high camps, fixed ropes and one Sherpa per climber.",
  "kwangde-peak-climbing":
    "Climb Kwangde Ri (6,011 m) by its south-west ridge, the peak on Namche Bazaar's southern skyline: 16 days of AD+ mixed climbing with one Sherpa per climber.",
  "kyajo-ri-peak-climbing":
    "Climb Kyajo Ri (6,186 m), an AD+ mixed route in the empty Kyajo Drangka valley above Namche: 16 days with fixed ropes and one Sherpa per climber.",
  "langshisha-ri-expedition":
    "Climb Langshisha Ri (6,427 m) at the head of the Langtang valley: a 17-day AD snow and ice route with base camp just five days from Kathmandu.",
  "langtang-lirung-expedition":
    "Climb Langtang Lirung (7,227 m), the highest peak of the Langtang Himal and one of Nepal's hardest 7,000 m routes: 29 days, grade TD-, for alpinists.",
  "larkya-peak-climbing":
    "Climb Larkya Peak (6,249 m) above the Larkya La on the Manaslu Circuit: a 21-day PD+ snow and ice route with full acclimatisation and the pass to finish.",
  "lobuche-east-peak-climbing":
    "Climb Lobuche East to the true 6,119 m summit, not the 5,970 m false one: 18 days with Khumbu acclimatisation, a 5,400 m high camp and a reserve day.",
  "lobuche-peak-and-island-peak-climbing":
    "Climb Lobuche East (6,119 m) and Island Peak (6,189 m) in 23 days on one acclimatisation, with a high camp on each and a reserve day for both summits.",
  "makalu-base-camp-with-sherpani-col-and-mera-peak-climbing":
    "Trek to Makalu Base Camp, cross the Sherpani Col (6,180 m) and West Col into the Hongu, and climb Mera Peak (6,476 m): 29 days on Nepal's hardest traverse.",
  "makalu-expedition":
    "Climb Makalu (8,485 m) up the Barun valley on a 51-day expedition with two rotations, a 1:1 Sherpa, seven bottles of oxygen and five reserve days.",
  "manaslu-expedition":
    "Climb Manaslu (8,163 m), the usual first 8,000 m peak, on a 47-day expedition with two rotations, a 1:1 Sherpa, five bottles of oxygen and the true summit.",
  "mera-and-island-peak-climbing":
    "Climb Mera Peak (6,476 m) and Island Peak (6,189 m) on a 25-day traverse through the Hongu valley and over the technical Amphu Lapcha, with no backtracking.",
  "mera-island-and-lobuche-peak-climbing":
    "Climb Mera Peak, Island Peak and Lobuche East on a 30-day traverse from the Hinku to the Khumbu over the Amphu Lapcha: three 6,000 m summits.",
  "mera-peak-amphu-lapcha":
    "Climb Mera Peak (6,476 m), cross the Hongu valley and the technical Amphu Lapcha (5,845 m) into the Khumbu: 21 days with full camping support.",
  "mera-peak-climbing":
    "Climb Mera Peak (6,476 m), Nepal's highest trekking peak, in 18 days via the quiet Hinku valley: a 30° glacier route, a 5,800 m high camp and a spare day.",
  "pachermo-and-kyajo-ri-peak-climbing":
    "Climb Pachermo (6,187 m) in Rolwaling, cross the Tashi Lapcha into the Khumbu and finish on Kyajo Ri (6,186 m): 26 days, AD- to AD+, no ground walked twice.",
  "phari-lapcha-peak-climbing":
    "Climb Phari Lapcha (6,017 m) above Machhermo in the Gokyo valley: a 16-day AD- mixed route with a fixed rock step and one Sherpa per climber.",
  "pisang-peak-climbing":
    "Climb Pisang Peak (6,091 m), a snow pyramid with a 45–50° finish above the Marsyangdi, then cross the Thorong La. 18 days on the Annapurna Circuit.",
  "pokalde-island-and-lobuche-climbing":
    "Climb Pokalde (5,806 m), Lobuche East (6,119 m) and Island Peak (6,189 m) in 26 days, in rising difficulty, crossing the Kongma La between peaks.",
  "pokalde-peak-climbing":
    "Climb Pokalde Peak (5,806 m), the Khumbu's most approachable permitted peak, a rock and snow ridge with no glacier, then cross the Kongma La. 16 days.",
  "pumori-expedition":
    "Climb Pumori (7,161 m) above Everest Base Camp on a 36-day grade D expedition with three camps, a full rotation, progressive rope fixing and a 1:1 Sherpa.",
  "putha-hiunchuli-expedition":
    "Climb Putha Hiunchuli (7,246 m), the westernmost summit of the Dhaulagiri chain, on a 29-day PD+ expedition through Dolpo: fine 8,000 m preparation.",
  "saribung-peak-climbing":
    "Climb Saribung Peak (6,346 m) in the Damodar Himal on a 25-day PD+ expedition through restricted Upper Mustang, Lo Manthang and the Damodar Kunda lakes.",
  "short-ama-dablam-expedition":
    "Climb Ama Dablam in 23 days on a compressed schedule for experienced climbers, with one rotation to Camp 1, one Sherpa per climber and a reserve day.",
  "short-mera-peak-climbing":
    "Climb Mera Peak in 15 days on a compressed schedule for experienced trekkers, keeping the Hinku approach, the Khare training day and the 5,800 m high camp.",
  "singu-chuli-peak-climbing":
    "Climb Singu Chuli (Fluted Peak, 6,501 m) from the Annapurna Sanctuary: 21 days of grade D fluted ice with one Sherpa per climber. For experienced alpinists.",
  "thamserku-expedition":
    "Climb Thamserku (6,623 m), the rarely climbed fluted peak above Namche, on a 23-day grade TD- expedition with two high camps and a technical Sherpa each.",
  "tharpu-chuli-and-singu-chuli-two-peaks-climbing":
    "Climb Tharpu Chuli (Tent Peak, 5,663 m) and Singu Chuli (Fluted Peak, 6,501 m) from one Annapurna Sanctuary base camp: 24 days, PD+ then grade D ice.",
  "three-peaks-climbing-island-lobuche-kyajo-ri":
    "Climb Island Peak, Lobuche East and the technical Kyajo Ri in 30 days, in rising difficulty, finishing on an AD+ mixed route above Thame.",
  "tilicho-peak-expedition":
    "Climb Tilicho Peak (7,134 m) from a base camp above Tilicho Lake, a rarely climbed 7,000 m peak: 30 days, two camps, a rotation and one Sherpa per climber.",
  "tukuche-peak-expedition":
    "Climb Tukuche Peak (6,920 m) from Hidden Valley behind Dhaulagiri, an AD+ route few parties try: 26 days, two camps, a rotation and one Sherpa per climber.",
  "yala-peak-climbing":
    "Climb Yala Peak (5,520 m) above Kyanjin Gompa in 15 days, with no flight and no mountaineering experience needed. Shishapangma and Langtang Lirung in view.",
  "yalung-ri-and-pachermo-peak-climbing":
    "Climb Yalung Ri (5,630 m), then Pachermo (6,187 m), on a 23-day Rolwaling traverse over the Tashi Lapcha into the Khumbu: a PD warm-up and an AD- main peak.",
  "lumbini-tour":
    "Three days in Lumbini with flights from Kathmandu: the Maya Devi Temple, the Ashoka Pillar, the monastic zone and Tilaurakot in ancient Kapilvastu.",
  "muktinath-pilgrimage-tour":
    "A four-day Muktinath pilgrimage from Kathmandu via Pokhara and Jomsom, with darshan at the temple, the 108 water spouts and the Jwala Mai flame.",
  // Saved cut off mid-sentence.
  "upper-mustang-photography-tour":
    "A nine-day Upper Mustang photography tour by jeep to Lo Manthang (3,840 m), with the Chhoser caves, Kagbeni, Charang and the wind-carved desert cliffs.",
  "luxury-nepal-honeymoon-tour":
    "A seven-day luxury Nepal honeymoon with five-star hotels, an Everest mountain flight, three nights at a Pokhara spa resort and a premium Chitwan lodge.",
  "nepal-honeymoon-tour":
    "A six-day Nepal honeymoon for two: Kathmandu's old cities, a private boat and candle-lit dinner in Pokhara, Sarangkot sunrise and a Chitwan jungle stay.",
};

const TITLES: Record<string, string> = {
  "pokhara-day-tour-with-sarangkot-sunrise": "Pokhara Day Tour with Sarangkot Sunrise: Price & Booking",
};

/** "an" before 8, 11 and 18 (and 80, 800, 8,000…), which are said with a vowel; "a" before the rest. */
function article(days: string, capital: boolean): string {
  const an = /^8/.test(days) || /^1[18]$/.test(days);
  const word = an ? "an" : "a";
  return capital ? word[0].toUpperCase() + word.slice(1) : word;
}

/** "An 14-day" → "A 14-day", "a 11-day" → "an 11-day". */
function fixArticles(text: string): string {
  return text.replace(/\b([Aa])n? (\d+)-day\b/g, (_, a: string, days: string) => `${article(days, a === "A")} ${days}-day`);
}

const MAX_DESCRIPTION = 160;

const BLOG_DESCRIPTION =
  "Nepal trekking guides from a Pokhara team: best seasons, permits, costs, packing lists, altitude advice and route notes for treks across the Himalayas.";

async function main() {
  const backup: Record<string, unknown[]> = { treks: [], settings: [] };
  const counts: Record<string, number> = {};
  const bump = (k: string) => (counts[k] = (counts[k] ?? 0) + 1);

  for (const [slug, text] of Object.entries(DESCRIPTIONS)) {
    if (text.length > MAX_DESCRIPTION) throw new Error(`${slug}: new description is ${text.length} characters`);
  }

  const treks = await prisma.trek.findMany({
    select: { id: true, slug: true, metaTitle: true, metaDescription: true, overview: true, sectionData: true },
  });
  const known = new Set(treks.map((t) => t.slug));
  for (const slug of [...Object.keys(DESCRIPTIONS), ...Object.keys(TITLES)]) {
    if (!known.has(slug)) throw new Error(`No trip with slug "${slug}"`);
  }

  const updates: Array<{ id: string; slug: string; data: Record<string, string> }> = [];
  for (const t of treks) {
    const data: Record<string, string> = {};
    const description = fixArticles(DESCRIPTIONS[t.slug] ?? t.metaDescription ?? "");
    if (description && description !== (t.metaDescription ?? "")) {
      data.metaDescription = description;
      bump(DESCRIPTIONS[t.slug] ? "meta description rewritten" : "meta description article fixed");
    }
    if (TITLES[t.slug] && TITLES[t.slug] !== t.metaTitle) {
      data.metaTitle = TITLES[t.slug];
      bump("meta title");
    }
    const overview = fixArticles(t.overview);
    if (overview !== t.overview) {
      data.overview = overview;
      bump("overview article fixed");
    }
    if (t.sectionData) {
      const sectionData = fixArticles(t.sectionData);
      if (sectionData !== t.sectionData) {
        JSON.parse(sectionData); // still valid JSON
        data.sectionData = sectionData;
        bump("section description article fixed");
      }
    }
    if (Object.keys(data).length) {
      updates.push({ id: t.id, slug: t.slug, data });
      backup.treks.push({ id: t.id, slug: t.slug, ...Object.fromEntries(Object.keys(data).map((k) => [k, (t as any)[k]])) });
    }
  }

  // Footer badges → the company's listings.
  const settings = await prisma.siteSetting.findUnique({ where: { id: "site-settings" }, select: { pageContent: true } });
  let pageContentUpdate: string | null = null;
  if (settings?.pageContent) {
    const content = JSON.parse(settings.pageContent);
    const footer = content.footer ?? {};
    let changed = false;
    const link = (items: any[] | undefined, match: RegExp, href: string, label: string) => {
      for (const item of items ?? []) {
        if (match.test(item?.name ?? "") && item.href !== href) {
          item.href = href;
          changed = true;
          bump(label);
        }
      }
    };
    link(footer.recommendedOn, /^google$/i, GOOGLE, "footer Google badge linked");
    link(footer.recommendedOn, /^trip ?advisor$/i, TRIPADVISOR, "footer Tripadvisor badge linked");
    link(footer.recognitions, /tripadvisor/i, TRIPADVISOR, "footer Travelers' Choice badge linked");
    if (content.blog?.seo && content.blog.seo.description !== BLOG_DESCRIPTION) {
      if (BLOG_DESCRIPTION.length > MAX_DESCRIPTION) throw new Error("blog description too long");
      content.blog.seo.description = BLOG_DESCRIPTION;
      changed = true;
      bump("blog index meta description");
    }
    if (changed) {
      backup.settings.push({ id: "site-settings", pageContent: settings.pageContent });
      pageContentUpdate = JSON.stringify(content);
    }
  }

  for (const u of updates) {
    for (const [k, v] of Object.entries(u.data)) if (k !== "overview" && k !== "sectionData") console.log(`${u.slug} · ${k} (${v.length}): ${v}`);
  }
  console.log("\n", counts);

  if (DRY_RUN) {
    console.log("\nDry run: nothing written.");
    return;
  }

  mkdirSync(BACKUP_DIR, { recursive: true });
  const backupFile = `${BACKUP_DIR}seo-audit-2026-12-05-${Date.now()}.json`;
  writeFileSync(backupFile, JSON.stringify(backup, null, 2));
  console.log(`\nBackup: ${backupFile}`);

  for (const u of updates) await prisma.trek.update({ where: { id: u.id }, data: u.data });
  if (pageContentUpdate) {
    await prisma.siteSetting.update({ where: { id: "site-settings" }, data: { pageContent: pageContentUpdate } });
  }
  console.log(`Updated ${updates.length} trip(s)${pageContentUpdate ? " and the footer" : ""}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
