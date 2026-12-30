-- CreateTable
CREATE TABLE "HomePageSetting" (
    "id" TEXT NOT NULL DEFAULT 'homepage',
    "showHeroBanner" BOOLEAN NOT NULL DEFAULT true,
    "showCategories" BOOLEAN NOT NULL DEFAULT true,
    "showFeaturedProducts" BOOLEAN NOT NULL DEFAULT true,
    "showFlashSale" BOOLEAN NOT NULL DEFAULT true,
    "showBestSelling" BOOLEAN NOT NULL DEFAULT true,
    "showNewArrivals" BOOLEAN NOT NULL DEFAULT true,
    "showPromoBanner" BOOLEAN NOT NULL DEFAULT true,
    "showNewsletter" BOOLEAN NOT NULL DEFAULT true,
    "heroTitle" TEXT NOT NULL DEFAULT '',
    "heroDescription" TEXT NOT NULL DEFAULT '',
    "heroImageUrl" TEXT NOT NULL DEFAULT '',
    "heroImagePublicId" TEXT NOT NULL DEFAULT '',
    "promoTitle" TEXT NOT NULL DEFAULT '',
    "promoDescription" TEXT NOT NULL DEFAULT '',
    "promoImageUrl" TEXT NOT NULL DEFAULT '',
    "promoImagePublicId" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HomePageSetting_pkey" PRIMARY KEY ("id")
);
