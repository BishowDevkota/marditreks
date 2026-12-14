-- Treks have no regions any more: a trip belongs to a category and nothing
-- else. Admin → Regions, region pages (/<category>/<region>), the region tabs
-- in the header menu and the Region filter are gone.
--
-- Destructive: drops the region table and the treks' region columns. Apply it
-- only once the code that no longer reads them is deployed — the previous
-- release selects these columns and fails without them.

-- DropForeignKey
ALTER TABLE "category_regions" DROP CONSTRAINT "category_regions_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "treks" DROP CONSTRAINT "treks_regionId_fkey";

-- AlterTable
ALTER TABLE "treks" DROP COLUMN "region",
DROP COLUMN "regionId";

-- DropTable
DROP TABLE "category_regions";
