-- Region pages (/<category>/<region>): content written in Admin → Regions.
-- Additive only: every column is nullable or has a default.
ALTER TABLE "category_regions"
  ADD COLUMN "pageEnabled" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "heading" TEXT,
  ADD COLUMN "intro" TEXT,
  ADD COLUMN "content" TEXT,
  ADD COLUMN "faqs" TEXT,
  ADD COLUMN "heroImage" TEXT,
  ADD COLUMN "metaTitle" TEXT,
  ADD COLUMN "metaDescription" TEXT,
  ADD COLUMN "relatedPosts" TEXT;
