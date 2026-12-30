
"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination, Navigation } from "swiper/modules";

import "swiper/css";
import "swiper/css/pagination";
import "swiper/css/navigation";

type Banner = {
  id: string;
  title: string;
  subtitle: string;
  content: string;
  imageUrl: string;
  buttonText: string;
  buttonUrl: string;
};

export default function HeroSlider({
  banners,
}: {
  banners: Banner[];
}) {
  if (!banners.length) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-8">
      <Swiper
        modules={[Autoplay, Pagination, Navigation]}
        slidesPerView={1}
        loop={banners.length > 1}
        autoplay={
          banners.length > 1
            ? {
                delay: 4000,
                disableOnInteraction: false,
              }
            : false
        }
        pagination={{ clickable: true }}
        navigation={banners.length > 1}
        className="overflow-hidden rounded-3xl"
      >
        {banners.map((banner) => (
          <SwiperSlide key={banner.id}>
            <div
              className="relative flex min-h-[350px] items-center overflow-hidden bg-[#e4eeea] bg-cover bg-center p-8 sm:min-h-[450px] sm:p-12"
              style={
                banner.imageUrl
                  ? {
                      backgroundImage: `url("${banner.imageUrl}")`,
                    }
                  : undefined
              }
            >
              <div className="absolute inset-0 bg-black/40" />

              <div className="relative z-10 max-w-xl text-white">
                <h1 className="text-3xl font-extrabold sm:text-5xl">
                  {banner.title}
                </h1>

                {banner.subtitle && (
                  <p className="mt-4 text-sm sm:text-base">
                    {banner.subtitle}
                  </p>
                )}

                {banner.content && (
                  <p className="mt-3 text-sm text-white/90">
                    {banner.content}
                  </p>
                )}

                {banner.buttonText && (
                  <Link
                    href={banner.buttonUrl || "/shop"}
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-[#123b36] transition hover:bg-[#123b36] hover:text-white"
                  >
                    {banner.buttonText}
                    <ArrowRight size={17} />
                  </Link>
                )}
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
