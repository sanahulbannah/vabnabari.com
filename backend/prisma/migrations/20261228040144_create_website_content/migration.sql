/*
  Warnings:

  - You are about to drop the column `heroDescription` on the `WebsiteContent` table. All the data in the column will be lost.
  - You are about to drop the column `heroImagePublicId` on the `WebsiteContent` table. All the data in the column will be lost.
  - You are about to drop the column `heroImageUrl` on the `WebsiteContent` table. All the data in the column will be lost.
  - You are about to drop the column `heroTitle` on the `WebsiteContent` table. All the data in the column will be lost.
  - You are about to drop the column `promoDescription` on the `WebsiteContent` table. All the data in the column will be lost.
  - You are about to drop the column `promoImagePublicId` on the `WebsiteContent` table. All the data in the column will be lost.
  - You are about to drop the column `promoImageUrl` on the `WebsiteContent` table. All the data in the column will be lost.
  - You are about to drop the column `promoTitle` on the `WebsiteContent` table. All the data in the column will be lost.
  - You are about to drop the column `showBestSelling` on the `WebsiteContent` table. All the data in the column will be lost.
  - You are about to drop the column `showCategories` on the `WebsiteContent` table. All the data in the column will be lost.
  - You are about to drop the column `showFeaturedProducts` on the `WebsiteContent` table. All the data in the column will be lost.
  - You are about to drop the column `showFlashSale` on the `WebsiteContent` table. All the data in the column will be lost.
  - You are about to drop the column `showHeroBanner` on the `WebsiteContent` table. All the data in the column will be lost.
  - You are about to drop the column `showNewArrivals` on the `WebsiteContent` table. All the data in the column will be lost.
  - You are about to drop the column `showNewsletter` on the `WebsiteContent` table. All the data in the column will be lost.
  - You are about to drop the column `showPromoBanner` on the `WebsiteContent` table. All the data in the column will be lost.
  - Added the required column `title` to the `WebsiteContent` table without a default value. This is not possible if the table is not empty.
  - Added the required column `type` to the `WebsiteContent` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "WebsiteContentType" AS ENUM ('banner', 'promo', 'service', 'category', 'flashSale', 'featured', 'promoBanner', 'newArrivals');

-- CreateEnum
CREATE TYPE "WebsiteContentStatus" AS ENUM ('published', 'draft');

-- AlterTable
ALTER TABLE "WebsiteContent" DROP COLUMN "heroDescription",
DROP COLUMN "heroImagePublicId",
DROP COLUMN "heroImageUrl",
DROP COLUMN "heroTitle",
DROP COLUMN "promoDescription",
DROP COLUMN "promoImagePublicId",
DROP COLUMN "promoImageUrl",
DROP COLUMN "promoTitle",
DROP COLUMN "showBestSelling",
DROP COLUMN "showCategories",
DROP COLUMN "showFeaturedProducts",
DROP COLUMN "showFlashSale",
DROP COLUMN "showHeroBanner",
DROP COLUMN "showNewArrivals",
DROP COLUMN "showNewsletter",
DROP COLUMN "showPromoBanner",
ADD COLUMN     "buttonText" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "buttonUrl" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "content" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "enabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "imagePublicId" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "imageUrl" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "sortOrder" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "status" "WebsiteContentStatus" NOT NULL DEFAULT 'draft',
ADD COLUMN     "subtitle" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "title" TEXT NOT NULL,
ADD COLUMN     "type" "WebsiteContentType" NOT NULL,
ALTER COLUMN "id" DROP DEFAULT;

-- CreateIndex
CREATE INDEX "WebsiteContent_type_idx" ON "WebsiteContent"("type");

-- CreateIndex
CREATE INDEX "WebsiteContent_status_idx" ON "WebsiteContent"("status");

-- CreateIndex
CREATE INDEX "WebsiteContent_enabled_idx" ON "WebsiteContent"("enabled");

-- CreateIndex
CREATE INDEX "WebsiteContent_sortOrder_idx" ON "WebsiteContent"("sortOrder");
