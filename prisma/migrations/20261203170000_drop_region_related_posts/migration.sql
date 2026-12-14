-- Region pages no longer list related blog articles ("Planning guides").
ALTER TABLE "category_regions" DROP COLUMN "relatedPosts";
