import Link from "next/link";
import { ArrowRight, Truck, Headset, RotateCcw, Tag } from "lucide-react";

import Categories from "@/components/frontend/home/Categories";
import SectionHeading from "@/components/frontend/home/SectionHeading";
import FlashSale from "@/components/frontend/home/FalsSale";
import ProductParent from "@/components/frontend/home/ProductParent";
import { NewArrivals } from "@/components/frontend/home/NewArrivals";
import HeroSlider from "@/components/frontend/home/Hero";
import { cacheLife } from "next/cache";

export const instant = false;

type ContentType =
  | "banner"
  | "promo"
  | "service"
  | "category"
  | "flashSale"
  | "featured"
  | "promoBanner"
  | "newArrivals";

type ContentItem = {
  id: string;
  type: ContentType;
  title: string;
  subtitle: string;
  content: string;
  imageUrl: string;
  imagePublicId: string;
  buttonText: string;
  buttonUrl: string;
  status: "published" | "draft";
  enabled: boolean;
  sortOrder: number;
  updatedAt: string;
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

async function getWebsiteContent(): Promise<ContentItem[]> {
  "use cache";
  cacheLife("minutes");
  try {
    const res = await fetch(`${API_URL}/website-content`, {
      cache: "no-store",
    });

    if (!res.ok) {
      return [];
    }

    const data = await res.json();

    const contents = Array.isArray(data) ? data : data.data || [];

    if (!Array.isArray(contents)) {
      return [];
    }

    return contents
      .filter(
        (item: ContentItem) => item.enabled && item.status === "published",
      )
      .sort((a: ContentItem, b: ContentItem) => a.sortOrder - b.sortOrder);
  } catch (error) {
    console.error("Website content fetch error:", error);
    return [];
  }
}

const features = [
  { icon: Truck, label: "দ্রুত হোম ডেলিভারি" },
  { icon: Tag, label: "সেরা দামের অফার" },
  { icon: RotateCcw, label: "সহজ রিটার্ন" },
  { icon: Headset, label: "কাস্টমার সাপোর্ট" },
];

export default async function Home() {
  const contents = await getWebsiteContent();

  const getContents = (type: ContentType) =>
    contents.filter((item) => item.type === type);

  const banners = getContents("banner");
  const promos = getContents("promo");
  const services = getContents("service");
  const categories = getContents("category");
  const flashSales = getContents("flashSale");
  const featuredProducts = getContents("featured");
  const promoBanners = getContents("promoBanner");
  const newArrivals = getContents("newArrivals");

  return (
    <main className="min-h-screen bg-white text-gray-900">
      {/* Topbar */}
      <div className="hidden bg-[#123b36] py-2 text-white sm:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 text-xs">
          <p>
            {promos[0]?.title ||
              "Welcome to our store! Quality products, best prices."}
          </p>

          <div className="flex gap-5">
            <span>📞 +880 1234-567890</span>
            <span>Help Center</span>
          </div>
        </div>
      </div>

      {/* Hero Slider */}
      <HeroSlider banners={banners} />

      {/* Promotional Cards */}
      {promos.length > 0 && (
        <section className="mx-auto grid max-w-7xl gap-4 px-4 py-8 sm:grid-cols-2 lg:grid-cols-3">
          {promos.map((promo) => (
            <div
              key={promo.id}
              className="relative overflow-hidden rounded-2xl bg-[#e4eeea] p-6"
            >
              {promo.imageUrl && (
                <div
                  className="absolute inset-0 bg-cover bg-center opacity-20"
                  style={{
                    backgroundImage: `url("${promo.imageUrl}")`,
                  }}
                />
              )}

              <div className="relative z-10">
                <h2 className="text-xl font-bold text-[#123b36]">
                  {promo.title}
                </h2>

                {promo.subtitle && (
                  <p className="mt-2 text-sm text-gray-700">{promo.subtitle}</p>
                )}

                {promo.buttonText && (
                  <Link
                    href={promo.buttonUrl || "/shop"}
                    className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#123b36]"
                  >
                    {promo.buttonText}
                    <ArrowRight size={16} />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Features */}
      {services.length > 0 && (
        <section className="border-y border-gray-100 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="mx-auto grid max-w-5xl grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {services.map((service, index) => {
                const Icon = features[index % features.length].icon;

                return (
                  <div
                    key={service.id}
                    className="group flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-4 transition-all duration-300 hover:-translate-y-1 hover:border-primary/20 hover:bg-light-bg hover:shadow-md"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-light-bg text-primary transition-colors duration-300 group-hover:bg-white group-hover:shadow-sm">
                      <Icon size={21} strokeWidth={1.8} />
                    </span>

                    <span className="text-sm font-medium leading-5 text-secondary transition-colors group-hover:text-primary">
                      {service.title}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Categories */}
      {categories.length > 0 && <Categories />}

      {/* Flash Sale */}
      {flashSales.length > 0 && <FlashSale />}

      {/* Featured Products */}
      {featuredProducts.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16">
          <SectionHeading
            title={featuredProducts[0].title || "Featured Products"}
            subtitle={
              featuredProducts[0].subtitle ||
              "Handpicked products that our customers love."
            }
          />

          <ProductParent />

          {featuredProducts[0].buttonText && (
            <div className="mt-8 text-center">
              <Link
                href={featuredProducts[0].buttonUrl || "/shop"}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-700 px-7 py-3 text-sm font-bold text-emerald-700 transition hover:bg-emerald-700 hover:text-white"
              >
                {featuredProducts[0].buttonText}
                <ArrowRight size={17} />
              </Link>
            </div>
          )}
        </section>
      )}

      {/* Promotional Banners */}
      {promoBanners.length > 0 && (
        <section className="mx-auto grid max-w-7xl gap-5 px-4 pb-16 md:grid-cols-2">
          {promoBanners.map((banner) => (
            <div
              key={banner.id}
              className="relative min-h-65 overflow-hidden rounded-3xl bg-[#e4eeea] p-8"
            >
              {banner.imageUrl && (
                <div
                  className="absolute inset-0 bg-cover bg-center"
                  style={{
                    backgroundImage: `url("${banner.imageUrl}")`,
                  }}
                />
              )}

              <div className="absolute inset-0 bg-white/70" />

              <div className="relative z-10 max-w-[65%]">
                <h2 className="mt-3 text-2xl font-extrabold text-gray-900 sm:text-3xl">
                  {banner.title}
                </h2>

                {banner.subtitle && (
                  <p className="mt-3 text-sm text-gray-600">
                    {banner.subtitle}
                  </p>
                )}

                {banner.buttonText && (
                  <Link
                    href={banner.buttonUrl || "/shop"}
                    className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#123b36]"
                  >
                    {banner.buttonText}
                    <ArrowRight size={17} />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* New Arrivals */}
      {newArrivals.length > 0 && (
        <section>
          <NewArrivals />
        </section>
      )}
    </main>
  );
}
