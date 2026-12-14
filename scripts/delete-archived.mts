/**
 * Delete archived products and retired trip guides from the database.
 *
 *   products   every trek row with status "archived" (the old "-package"
 *              pages), with its itinerary, prices, gallery rows, FAQs and reviews
 *   articles   every draft listed in blog-content/retired.ts
 *
 * The redirects that send their old URLs to a live page are kept. Cloudinary
 * images are not deleted: most are shared with the trips still on sale.
 *
 * Nothing is deleted unless every row passes the checks: an active redirect to
 * a live page, no booking on the product, and a backup file that has been
 * written and read back. The backup restores everything:
 *
 *   npx tsx scripts/delete-archived.mts                          # dry run
 *   npx tsx scripts/delete-archived.mts --apply --backup <file>
 *   npx tsx scripts/delete-archived.mts --rehearse <file>        # delete + restore a few rows, then roll back
 *   npx tsx scripts/delete-archived.mts --restore <file>
 */
import "dotenv/config";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { normalizeLegacyPath } from "../lib/legacy-redirect-path";
import { RETIRED_GUIDES } from "./blog-content/retired";

const option = (name: string) => {
  const i = process.argv.indexOf(name);
  return i === -1 ? undefined : process.argv[i + 1];
};
const APPLY = process.argv.includes("--apply");

const CHILDREN = ["itinerary", "pricingTiers", "availableDates", "galleryImages", "faqs", "reviews"] as const;
type Row = Record<string, unknown> & { id: string };
type Backup = {
  createdAt: string;
  treks: Row[];
  children: Record<(typeof CHILDREN)[number], Row[]>;
  posts: Row[];
};

async function collect(): Promise<Backup> {
  const treks = await prisma.trek.findMany({ where: { status: "archived" } });
  const where = { trekId: { in: treks.map((t) => t.id) } };
  const posts = await prisma.blogPost.findMany({ where: { status: "draft", slug: { in: Object.keys(RETIRED_GUIDES) } } });
  return JSON.parse(
    JSON.stringify({
      createdAt: new Date().toISOString(),
      treks,
      children: {
        itinerary: await prisma.itineraryDay.findMany({ where }),
        pricingTiers: await prisma.pricingTier.findMany({ where }),
        availableDates: await prisma.availableDate.findMany({ where }),
        galleryImages: await prisma.trekGalleryImage.findMany({ where }),
        faqs: await prisma.trekFaq.findMany({ where }),
        reviews: await prisma.trekReview.findMany({ where }),
      },
      posts,
    })
  );
}

async function check(data: Backup): Promise<string[]> {
  const problems: string[] = [];
  const redirects = new Map(
    (await prisma.legacyRedirect.findMany({ where: { active: true } })).map((r) => [normalizeLegacyPath(r.oldPath), r.newPath])
  );
  const categories = new Map((await prisma.category.findMany({ select: { id: true, slug: true } })).map((c) => [c.id, c.slug]));
  const live = new Set<string>();
  for (const t of await prisma.trek.findMany({ where: { status: "published" }, select: { slug: true, category: { select: { slug: true } } } })) {
    live.add(`/${t.category?.slug}/${t.slug}`);
  }
  const needsRedirect = (path: string) => {
    const target = redirects.get(normalizeLegacyPath(path));
    if (!target) problems.push(`${path} has no redirect`);
    else if (!live.has(target)) problems.push(`${path} redirects to ${target}, which is not a live trip`);
  };
  for (const trek of data.treks) needsRedirect(`/${categories.get(String(trek.categoryId))}/${trek.slug}`);
  for (const post of data.posts) needsRedirect(`/blog/${post.slug}`);

  const booked = await prisma.booking.findMany({
    where: { trekSlug: { in: data.treks.map((t) => String(t.slug)) } },
    select: { id: true, trekSlug: true },
  });
  for (const booking of booked) problems.push(`booking ${booking.id} is for ${booking.trekSlug}`);
  return problems;
}

const counts = (data: Backup) => ({
  products: data.treks.length,
  ...Object.fromEntries(CHILDREN.map((name) => [name, data.children[name].length])),
  articles: data.posts.length,
});

type Tx = Prisma.TransactionClient;

async function remove(tx: Tx, data: Backup) {
  const treks = await tx.trek.deleteMany({ where: { id: { in: data.treks.map((t) => t.id) }, status: "archived" } });
  const posts = await tx.blogPost.deleteMany({ where: { id: { in: data.posts.map((p) => p.id) }, status: "draft" } });
  if (treks.count !== data.treks.length || posts.count !== data.posts.length) {
    throw new Error(`expected ${data.treks.length} products and ${data.posts.length} articles, matched ${treks.count} and ${posts.count}`);
  }
}

async function putBack(tx: Tx, data: Backup) {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  // One at a time: a trip's route file alone can be several hundred KB.
  for (const trek of data.treks) await tx.trek.create({ data: trek as any });
  const write = { skipDuplicates: true };
  await tx.itineraryDay.createMany({ data: data.children.itinerary as any, ...write });
  await tx.pricingTier.createMany({ data: data.children.pricingTiers as any, ...write });
  await tx.availableDate.createMany({ data: data.children.availableDates as any, ...write });
  await tx.trekGalleryImage.createMany({ data: data.children.galleryImages as any, ...write });
  await tx.trekFaq.createMany({ data: data.children.faqs as any, ...write });
  await tx.trekReview.createMany({ data: data.children.reviews as any, ...write });
  for (const post of data.posts) await tx.blogPost.create({ data: post as any });
  /* eslint-enable @typescript-eslint/no-explicit-any */
}

const LONG = { maxWait: 30_000, timeout: 600_000 };

/** A few of each, so the rehearsal holds no more rows than it needs to. */
function sample(data: Backup): Backup {
  const treks = data.treks.slice(0, 3);
  const ids = new Set(treks.map((t) => t.id));
  return {
    ...data,
    treks,
    posts: data.posts.slice(0, 3),
    children: Object.fromEntries(
      CHILDREN.map((name) => [name, data.children[name].filter((row) => ids.has(String(row.trekId)))])
    ) as Backup["children"],
  };
}

async function main() {
  const restoreFrom = option("--restore");
  if (restoreFrom) {
    const data: Backup = JSON.parse(readFileSync(restoreFrom, "utf8"));
    await prisma.$transaction((tx) => putBack(tx, data), LONG);
    console.log("Restored:", counts(data));
    return;
  }

  const rehearse = option("--rehearse");
  if (rehearse) {
    const data = sample(JSON.parse(readFileSync(rehearse, "utf8")));
    const read = (tx: Tx) =>
      Promise.all([
        tx.trek.findMany({ where: { id: { in: data.treks.map((t) => t.id) } }, orderBy: { id: "asc" }, include: { itinerary: { orderBy: { id: "asc" } }, pricingTiers: { orderBy: { id: "asc" } }, galleryImages: { orderBy: { id: "asc" } }, faqs: { orderBy: { id: "asc" } }, reviews: { orderBy: { id: "asc" } } } }),
        tx.blogPost.findMany({ where: { id: { in: data.posts.map((p) => p.id) } }, orderBy: { id: "asc" } }),
      ]);
    class RollBack extends Error {}
    try {
      await prisma.$transaction(async (tx) => {
        const before = JSON.stringify(await read(tx));
        await remove(tx, data);
        const gone = await read(tx);
        await putBack(tx, data);
        const after = JSON.stringify(await read(tx));
        console.log("Rehearsed on:", counts(data));
        console.log("  deleted:", gone[0].length === 0 && gone[1].length === 0);
        console.log("  restored byte for byte:", before === after, `(${Math.round(before.length / 1024)} KB)`);
        if (before !== after) process.exitCode = 1;
        throw new RollBack();
      }, LONG);
    } catch (err) {
      if (!(err instanceof RollBack)) throw err;
      console.log("  rolled back; the database is unchanged.");
    }
    return;
  }

  const data = await collect();
  const problems = await check(data);
  console.log("Found:", counts(data));
  const backup = option("--backup");
  if (backup) {
    if (existsSync(backup)) throw new Error(`${backup} already exists`);
    writeFileSync(backup, JSON.stringify(data));
    const read: Backup = JSON.parse(readFileSync(backup, "utf8"));
    if (JSON.stringify(read) !== JSON.stringify(data)) throw new Error("the backup did not read back as written");
    console.log(`Backup written and read back: ${backup}`);
  }
  if (problems.length > 0) {
    console.error(`${problems.length} problem(s) — nothing deleted:`);
    for (const problem of problems) console.error(`  ! ${problem}`);
    process.exitCode = 1;
    return;
  }
  console.log("Checks passed: every old URL redirects to a live trip, and no booking uses these products.");
  if (!APPLY) {
    console.log("Dry run. Re-run with --apply --backup <file> to delete.");
    return;
  }
  if (!backup) throw new Error("--apply needs --backup <file>");
  await prisma.$transaction((tx) => remove(tx, data), LONG);
  console.log("Deleted.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
