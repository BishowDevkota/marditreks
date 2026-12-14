-- schema.prisma changed this default without a migration; bring the database in line.
ALTER TABLE "site_settings" ALTER COLUMN "siteName" SET DEFAULT 'Green Compass Treks';
