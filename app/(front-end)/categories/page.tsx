/* eslint-disable @next/next/no-location-assign-relative-destination */

"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Search,
  ArrowRight,
  ChevronRight,
  LayoutGrid,
  Package,
  X,
} from "lucide-react";

type Category = {
  id: string;
  name: string;
  parentId?: string | null;
  image?: string | null;
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const getCategories = async () => {
      try {
        const res = await fetch(`${API_URL}/categories`, {
          cache: "no-store",
        });

        if (!res.ok) {
          throw new Error("Categories load failed");
        }

        const result = await res.json();

        setCategories(Array.isArray(result) ? result : result.data || []);
      } catch (error) {
        console.error(error);
        setError("ক্যাটাগরি লোড করা যায়নি। আবার চেষ্টা করো।");
      } finally {
        setLoading(false);
      }
    };

    getCategories();
  }, []);

  const mainCategories = categories.filter((category) => !category.parentId);

  const filteredCategories = useMemo(() => {
    return mainCategories.filter((category) =>
      category.name.toLowerCase().includes(search.toLowerCase()),
    );
  }, [mainCategories, search]);

  const selectedCategory = mainCategories.find(
    (category) => category.id === activeCategory,
  );

  const getSubcategories = (categoryId: string) => {
    return categories.filter((category) => category.parentId === categoryId);
  };

  const createSlug = (name: string) => {
    return name.toLowerCase().trim().replace(/\s+/g, "-");
  };

  return (
    <main className="min-h-screen bg-[#FAFAFA]">
      <section className="border-b border-gray-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <p className="mb-3 text-sm text-text">
            Home <span className="mx-2">/</span> Categories
          </p>

          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <span className="mb-3 inline-flex items-center gap-2 rounded-full bg-light-bg px-3 py-1.5 text-xs font-semibold text-primary">
                <LayoutGrid size={14} />
                Explore Collections
              </span>

              <h1 className="text-3xl font-bold text-secondary sm:text-4xl">
                Shop by Categories
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-text">
                Explore our wide range of collections and discover products that
                match your needs.
              </p>
            </div>

            <div className="text-sm text-text">
              <span className="font-semibold text-primary">
                {mainCategories.length}
              </span>{" "}
              Main Categories
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-secondary">All Categories</h2>
            <p className="mt-1 text-sm text-text">
              Find your favorite products by category.
            </p>
          </div>

          <div className="relative w-full sm:max-w-sm">
            <Search
              size={19}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search categories..."
              className="form-input !h-11 !rounded-xl !pl-10"
            />

            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 !bg-transparent !text-gray-400"
              >
                <X size={17} />
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="animate-pulse overflow-hidden rounded-2xl bg-white"
              >
                <div className="aspect-[4/3] bg-gray-200" />
                <div className="space-y-3 p-4">
                  <div className="h-4 w-2/3 rounded bg-gray-200" />
                  <div className="h-3 w-full rounded bg-gray-100" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-gray-100 bg-white py-20 text-center">
            <p className="text-sm text-red-500">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl !bg-primary px-5 py-2.5 text-sm !text-white"
            >
              Try Again
            </button>
          </div>
        ) : filteredCategories.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {filteredCategories.map((category) => {
              const subcategories = getSubcategories(category.id);

              return (
                <button
                  key={category.id}
                  onClick={() =>
                    setActiveCategory(
                      activeCategory === category.id ? null : category.id,
                    )
                  }
                  className={`group overflow-hidden rounded-2xl border text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${
                    activeCategory === category.id
                      ? "border-primary shadow-md"
                      : "border-gray-100"
                  } !bg-white`}
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-light-bg">
                    {category.image ? (
                      <img
                        src={category.image}
                        alt={category.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Package size={42} className="text-primary/40" />
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-60" />

                    <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-secondary transition-all group-hover:bg-primary group-hover:text-white">
                      <ArrowRight size={17} />
                    </span>
                  </div>

                  <div className="p-3 sm:p-4">
                    <h3 className="text-sm font-bold text-secondary transition-colors group-hover:text-primary sm:text-base">
                      {category.name}
                    </h3>

                    <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
                      <span className="text-xs text-text">
                        {subcategories.length} Subcategories
                      </span>

                      <span className="flex items-center gap-1 text-xs font-semibold text-primary">
                        Explore
                        <ChevronRight size={15} />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-gray-100 bg-white py-20 text-center">
            <Search size={38} className="mx-auto mb-4 text-gray-300" />

            <h3 className="font-semibold text-secondary">
              No Categories Found
            </h3>

            <p className="mt-2 text-sm text-text">
              Try searching with a different keyword.
            </p>

            <button
              onClick={() => setSearch("")}
              className="mt-5 rounded-xl !bg-primary px-5 py-2.5 text-sm !text-white"
            >
              Clear Search
            </button>
          </div>
        )}

        {selectedCategory && (
          <div className="mt-10 animate-fade-up rounded-2xl border border-gray-100 bg-white p-5 sm:p-7">
            <div className="mb-6 flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Explore Collection
                </span>

                <h2 className="mt-2 text-xl font-bold text-secondary sm:text-2xl">
                  {selectedCategory.name}
                </h2>

                <p className="mt-1 text-sm text-text">
                  Browse our {selectedCategory.name} subcategories.
                </p>
              </div>

              <button
                onClick={() => setActiveCategory(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full !bg-light-bg !text-secondary transition hover:!text-primary"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {getSubcategories(selectedCategory.id).map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => {
                    window.location.href = `/shop?category=${createSlug(
                      selectedCategory.name,
                    )}&subcategory=${createSlug(sub.name)}`;
                  }}
                  className="group flex items-center gap-3 rounded-xl border border-gray-100 !bg-white p-3 text-left transition-all hover:border-primary/30 hover:!bg-light-bg sm:p-4"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-light-bg text-primary transition group-hover:bg-white">
                    <Package size={19} />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-secondary group-hover:text-primary">
                      {sub.name}
                    </span>
                  </span>

                  <ChevronRight
                    size={16}
                    className="shrink-0 text-gray-400 transition group-hover:translate-x-1 group-hover:text-primary"
                  />
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
