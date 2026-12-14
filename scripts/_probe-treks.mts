import "dotenv/config";
import { prisma } from "../lib/prisma";

async function main() {
  const treks = await prisma.trek.findMany({ select: { slug: true, title: true, categoryId: true, status: true, price: true, duration: true, difficulty: true }, orderBy: { title: "asc" } });
  console.log("total", treks.length);
  console.log(treks.slice(0, 8));
}
main().catch(console.error).finally(() => prisma.$disconnect());
