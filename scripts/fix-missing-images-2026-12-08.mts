/**
 * One Cloudinary file the site pointed at is missing (it answers 404), found
 * on 2026-12-08 by fetching every image ID in the database:
 *
 *   mardi-treks/pisang-peak-climbing/pisang-peak-climbing-01-manang-in-snow
 *
 * It was in the Pisang Peak gallery and was the hero and share image of the
 * snowstorm-permits news post. Byte-identical copies of the photograph are
 * still in Cloudinary under other products' folders; this points both at one.
 *
 * The article bodies that used it, and the flash-floods article's missing
 * bridge photograph, come from the blog sources (scripts/blog-content), which
 * now name existing copies: scripts/blog-content/sync-articles.mts writes them.
 *
 * Everything it changes is saved to scripts/.backups/ first, and a second run
 * finds nothing to do.
 *
 *   npx tsx scripts/fix-missing-images-2026-12-08.mts --dry-run
 *   npx tsx scripts/fix-missing-images-2026-12-08.mts
 *   npx tsx scripts/fix-missing-images-2026-12-08.mts --restore scripts/.backups/missing-images-2026-12-08-<stamp>.json
 */
import "dotenv/config";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { prisma } from "../lib/prisma";

const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const RESTORE = args.includes("--restore") ? args[args.indexOf("--restore") + 1] : undefined;
const BACKUP_DIR = fileURLToPath(new URL("./.backups/", import.meta.url));

const MISSING = "mardi-treks/pisang-peak-climbing/pisang-peak-climbing-01-manang-in-snow";
const COPY = "mardi-treks/chulu-east-peak-climbing/chulu-east-peak-climbing-05-manang-in-snow";
/** What the photograph shows: villagers on a snowy flat roof in Manang. */
const GALLERY_ALT = "Fresh snow on the flat roofs of Manang, a day's walk up the Marsyangdi valley from Pisang.";

type Backup = {
  gallery: { id: string; imageId: string; alt: string | null }[];
  posts: { slug: string; heroImage: string | null; ogImage: string | null }[];
};

async function restore(file: string) {
  const backup = JSON.parse(readFileSync(file, "utf8")) as Backup;
  for (const g of backup.gallery) {
    await prisma.trekGalleryImage.update({ where: { id: g.id }, data: { imageId: g.imageId, alt: g.alt } });
  }
  for (const p of backup.posts) {
    await prisma.blogPost.update({ where: { slug: p.slug }, data: { heroImage: p.heroImage, ogImage: p.ogImage } });
  }
  console.log(`Restored ${backup.gallery.length} gallery image(s) and ${backup.posts.length} post(s) from ${file}`);
}

async function main() {
  if (RESTORE) return restore(RESTORE);

  const gallery = await prisma.trekGalleryImage.findMany({
    where: { imageId: MISSING },
    select: { id: true, imageId: true, alt: true, trek: { select: { slug: true } } },
  });
  const posts = await prisma.blogPost.findMany({
    where: { OR: [{ heroImage: MISSING }, { ogImage: MISSING }] },
    select: { slug: true, heroImage: true, ogImage: true },
  });

  if (!gallery.length && !posts.length) {
    console.log("Nothing points at the missing image any more.");
    return;
  }
  for (const g of gallery) console.log(`gallery  ${g.trek.slug}: ${MISSING} -> ${COPY}`);
  for (const p of posts) console.log(`post     ${p.slug}: hero/og -> ${COPY}`);
  if (DRY_RUN) {
    console.log("Dry run: nothing written.");
    return;
  }

  mkdirSync(BACKUP_DIR, { recursive: true });
  const backup: Backup = {
    gallery: gallery.map(({ id, imageId, alt }) => ({ id, imageId, alt })),
    posts,
  };
  const file = `${BACKUP_DIR}missing-images-2026-12-08-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
  writeFileSync(file, JSON.stringify(backup, null, 2));
  console.log(`Backup: ${file}`);

  for (const g of gallery) {
    await prisma.trekGalleryImage.update({ where: { id: g.id }, data: { imageId: COPY, alt: GALLERY_ALT } });
  }
  for (const p of posts) {
    await prisma.blogPost.update({
      where: { slug: p.slug },
      data: {
        heroImage: p.heroImage === MISSING ? COPY : p.heroImage,
        ogImage: p.ogImage === MISSING ? COPY : p.ogImage,
      },
    });
  }
  console.log(`Updated ${gallery.length} gallery image(s) and ${posts.length} post(s).`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
