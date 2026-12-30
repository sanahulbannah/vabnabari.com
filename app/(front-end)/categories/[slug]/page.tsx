/* eslint-disable @next/next/no-img-element */
"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Search } from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

type Category = {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  description: string | null;
  parentId: string | null;
  status: boolean;
};

function CategoryLoading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <p className="text-sm font-medium text-gray-500">Category loading...</p>
    </div>
  );
}

function CategoryContent() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [category, setCategory] = useState<Category | null>(null);
  const [subCategories, setSubCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!slug) return;

    const getSubCategories = async () => {
      try {
        setLoading(true);
        setError("");

        const [categoryRes, categoriesRes] = await Promise.all([
          fetch(`${API_URL}/categories/slug/${slug}`, {
            cache: "no-store",
          }),
          fetch(`${API_URL}/categories`, {
            cache: "no-store",
          }),
        ]);

        const categoryResult = await categoryRes.json();
        const categoriesResult = await categoriesRes.json();

        if (!categoryRes.ok || !categoryResult.success) {
          throw new Error("Category পাওয়া যায়নি");
        }

        if (!categoriesRes.ok || !categoriesResult.success) {
          throw new Error("Sub Category লোড করা যায়নি");
        }

        const currentCategory = categoryResult.data;

        const children = (categoriesResult.data ?? []).filter(
          (item: Category) =>
            String(item.parentId) === String(currentCategory.id) &&
            item.status === true,
        );

        setCategory(currentCategory);
        setSubCategories(children);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "কিছু একটা সমস্যা হয়েছে",
        );
      } finally {
        setLoading(false);
      }
    };

    getSubCategories();
  }, [slug]);

  const filteredCategories = useMemo(() => {
    return subCategories.filter((item) =>
      item.name.toLowerCase().includes(search.toLowerCase()),
    );
  }, [subCategories, search]);

  if (loading) {
    return <CategoryLoading />;
  }

  if (error || !category) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
        <h2 className="text-2xl font-bold text-gray-800">
          Category পাওয়া যায়নি
        </h2>
        <Link
          href="/"
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="relative overflow-hidden bg-primary/5">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 md:grid-cols-2 lg:px-8 lg:py-16">
          <div>
            <div className="mb-4 text-sm text-gray-500">
              <Link href="/" className="hover:text-primary">
                Home
              </Link>
              <span className="mx-2">/</span>
              <span className="font-medium text-primary">{category.name}</span>
            </div>

            <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">
              {category.name}
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-7 text-gray-600 sm:text-base">
              {category.description ||
                `Explore our ${category.name} categories.`}
            </p>

            <p className="mt-5 text-sm font-semibold text-primary">
              {subCategories.length} Sub Categories Available
            </p>
          </div>

          {category.image && (
            <div className="h-56 overflow-hidden rounded-2xl sm:h-72">
              <img
                src={category.image}
                alt={category.name}
                className="h-full w-full object-cover"
              />
            </div>
          )}
        </div>
      </div>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              Explore {category.name}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Showing {filteredCategories.length} sub categories
            </p>
          </div>

          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search categories..."
              className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-primary sm:w-64"
            />
          </div>
        </div>

        {filteredCategories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 py-20 text-center">
            <h3 className="text-lg font-semibold text-gray-800">
              No Sub Categories Found
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              এই Category-তে কোনো Sub Category পাওয়া যায়নি।
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {filteredCategories.map((item) => (
              <Link
                key={item.id}
                href={`/shop?category=${item.slug}`}
                className="group overflow-hidden rounded-2xl border border-gray-100 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="h-40 overflow-hidden bg-gray-100 sm:h-52">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-gray-400">
                      No Image
                    </div>
                  )}
                </div>

                <div className="p-3 text-center sm:p-4">
                  <h3 className="line-clamp-1 text-sm font-semibold text-gray-800 transition group-hover:text-primary sm:text-base">
                    {item.name}
                  </h3>

                  {item.description && (
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-gray-500">
                      {item.description}
                    </p>
                  )}

                  <span className="mt-3 inline-block text-xs font-semibold text-primary">
                    Explore Category →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function CategorySlugPage() {
  return (
    <Suspense fallback={<CategoryLoading />}>
      <CategoryContent />
    </Suspense>
  );
}
