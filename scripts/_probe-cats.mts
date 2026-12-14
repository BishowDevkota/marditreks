import "dotenv/config";
import { prisma } from "../lib/prisma";

async function main() {
  const cats = await prisma.category.findMany({
    orderBy: { sort: "asc" },
    include: { _count: { select: { treks: true } } },
  });
  for (const c of cats) {
    console.log(`\nCATEGORY ${c.name} (${c.slug}) sort=${c.sort} status=${c.status} treks=${c._count.treks}`);
    console.log(`  icon=${c.icon} hero=${c.heroImage}`);
    console.log(`  desc=${c.description?.slice(0,120)}`);
    console.log(`  metaTitle=${c.metaTitle}`);
    console.log(`  metaDesc=${c.metaDescription?.slice(0,120)}`);
  }
}
main().catch(console.error).finally(() => prisma.$disconnect());
