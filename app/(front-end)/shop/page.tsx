"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  SlidersHorizontal,
  Grid2X2,
  List,
  Heart,
  X,
} from "lucide-react";
import {
  Category,
  Product,
  getImages,
  getPrice,
  inStockVariant,
} from "../../../types/products";

const API = process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

export default function ShopPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [subcategory, setSubcategory] = useState("All");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState("newest");
  const [mobileFilter, setMobileFilter] = useState(false);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [wishlist, setWishlist] = useState<string[]>([]);

  useEffect(() => {
    const getData = async () => {
      try {
        const [pRes, cRes] = await Promise.all([
          fetch(`${API}/products`),
          fetch(`${API}/categories`),
        ]);
        if (!pRes.ok || !cRes.ok) throw new Error("Request failed");
        setProducts((await pRes.json()).data ?? []);
        setCategories((await cRes.json()).data ?? []);
      } catch (err) {
        console.error(err);
        setError("Products load করা যায়নি। আবার চেষ্টা করুন।");
      } finally {
        setLoading(false);
      }
    };
    getData();
  }, []);

  const childrenOf = (id: string) =>
    categories.filter((c) => c.parentId === id);

  // একটি category এবং তার সব নিচের category এর id
  const idsUnder = (id: string): string[] => [
    id,
    ...childrenOf(id).flatMap((c) => idsUnder(c.id)),
  ];

  const selected = subcategory !== "All" ? subcategory : category;
  const allowedIds = selected === "All" ? null : idsUnder(selected);
  const priceOf = (p: Product) => getPrice(p.productVariantByProductId?.[0]);
  const hasStock = (p: Product) =>
    (p.productVariantByProductId ?? []).some(inStockVariant);

  const filtered = products
    .filter(
      (p) =>
        p.status !== false &&
        p.name.toLowerCase().includes(search.trim().toLowerCase()) &&
        (!allowedIds || allowedIds.includes(p.categoryId)) &&
        (minPrice === "" || priceOf(p) >= Number(minPrice)) &&
        (maxPrice === "" || priceOf(p) <= Number(maxPrice)) &&
        (!inStock || hasStock(p)),
    )
    .sort((a, b) => {
      if (sort === "low") return priceOf(a) - priceOf(b);
      if (sort === "high") return priceOf(b) - priceOf(a);
      return b.createdAt.localeCompare(a.createdAt);
    });

  const resetFilters = () => {
    setSearch("");
    setCategory("All");
    setSubcategory("All");
    setMinPrice("");
    setMaxPrice("");
    setInStock(false);
    setSort("newest");
  };

  const radio = (
    name: string,
    label: string,
    checked: boolean,
    onChange: () => void,
  ) => (
    <label
      key={label}
      className="flex cursor-pointer items-center gap-2 text-sm text-text"
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="accent-primary"
      />
      {label}
    </label>
  );

  // component নয়, function: তাই input এর focus হারায় না
  const renderFilters = (prefix: string) => (
    <div className="space-y-7">
      <div>
        <h4 className="mb-3 font-semibold text-secondary">Categories</h4>
        <div className="space-y-3">
          {radio(`${prefix}-cat`, "All Categories", category === "All", () => {
            setCategory("All");
            setSubcategory("All");
          })}
          {categories
            .filter((c) => !c.parentId)
            .map((c) =>
              radio(`${prefix}-cat`, c.name, category === c.id, () => {
                setCategory(c.id);
                setSubcategory("All");
              }),
            )}
        </div>
      </div>

      {childrenOf(category).length > 0 && (
        <div>
          <h4 className="mb-3 font-semibold text-secondary">Subcategory</h4>
          <div className="space-y-3">
            {childrenOf(category).map((c) =>
              radio(`${prefix}-sub`, c.name, subcategory === c.id, () =>
                setSubcategory(c.id),
              ),
            )}
          </div>
        </div>
      )}

      <div>
        <h4 className="mb-3 font-semibold text-secondary">Price Range</h4>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            placeholder="Min ৳"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="form-input"
          />
          <input
            type="number"
            placeholder="Max ৳"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="form-input"
          />
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-secondary">
        <input
          type="checkbox"
          checked={inStock}
          onChange={(e) => setInStock(e.target.checked)}
          className="h-4 w-4 accent-primary"
        />
        In Stock Only
      </label>

      <button
        onClick={resetFilters}
        className="!bg-transparent text-sm !text-primary hover:underline"
      >
        Clear All
      </button>
    </div>
  );

  return (
    <main className="min-h-screen bg-[#FAFAFA]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="mb-6 text-3xl font-bold text-secondary">
          Shop All Products
        </h1>

        <div className="mb-7 flex flex-wrap items-center gap-3 rounded-2xl border border-gray-100 bg-white p-4">
          <div className="relative w-full sm:max-w-sm">
            <Search
              size={19}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="form-input h-11! pl-10!"
            />
          </div>
          <button
            onClick={() => setMobileFilter(true)}
            className="flex h-11 items-center gap-2 rounded-xl border border-gray-200 !bg-white px-4 text-sm !text-secondary lg:hidden"
          >
            <SlidersHorizontal size={17} /> Filters
          </button>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm sm:ml-auto"
          >
            <option value="newest">Newest First</option>
            <option value="low">Price: Low to High</option>
            <option value="high">Price: High to Low</option>
          </select>
          <button
            aria-label="Grid view"
            onClick={() => setView("grid")}
            className={`rounded-lg p-2.5 ${view === "grid" ? "!bg-light-bg !text-primary" : "!bg-white !text-text"}`}
          >
            <Grid2X2 size={18} />
          </button>
          <button
            aria-label="List view"
            onClick={() => setView("list")}
            className={`rounded-lg p-2.5 ${view === "list" ? "!bg-light-bg !text-primary" : "!bg-white !text-text"}`}
          >
            <List size={18} />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-7 lg:grid-cols-[250px_1fr]">
          <aside className="hidden h-fit rounded-2xl border border-gray-100 bg-white p-5 lg:block">
            {renderFilters("desktop")}
          </aside>

          <section>
            {loading ? (
              <p className="text-sm text-text">Loading...</p>
            ) : error ? (
              <p className="text-sm text-red-500">{error}</p>
            ) : filtered.length === 0 ? (
              <p className="text-sm text-text">
                No products found. Filter বদলে দেখুন।
              </p>
            ) : (
              <div
                className={
                  view === "grid"
                    ? "grid grid-cols-2 gap-4 xl:grid-cols-3"
                    : "flex flex-col gap-4"
                }
              >
                {filtered.map((product) => {
                  const href = `/shop/${product.slug}`;
                  const liked = wishlist.includes(product.id);
                  return (
                    <article
                      key={product.id}
                      className={`group overflow-hidden rounded-2xl border border-gray-100 bg-white transition hover:shadow-lg ${view === "list" ? "flex" : ""}`}
                    >
                      <div
                        className={`relative bg-light-bg ${view === "list" ? "w-36 shrink-0 sm:w-52" : "aspect-square"}`}
                      >
                        <Link href={href} className="block h-full">
                          {getImages(product)[0] && (
                            <img
                              src={getImages(product)[0]}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </Link>
                        <button
                          aria-label="Toggle wishlist"
                          onClick={() =>
                            setWishlist((w) =>
                              liked
                                ? w.filter((i) => i !== product.id)
                                : [...w, product.id],
                            )
                          }
                          className="absolute right-2 top-2 rounded-full !bg-white p-2 !text-secondary shadow-sm"
                        >
                          <Heart
                            size={17}
                            fill={liked ? "currentColor" : "none"}
                          />
                        </button>
                      </div>
                      <div className="flex flex-1 flex-col p-3 sm:p-4">
                        <p className="text-xs text-text">
                          {product.category?.name}
                        </p>
                        <Link
                          href={href}
                          className="line-clamp-2 text-sm font-semibold text-secondary group-hover:text-primary sm:text-base"
                        >
                          {product.name}
                        </Link>
                        <span className="mt-2 text-lg font-bold text-primary">
                          ৳{priceOf(product)}
                        </span>
                        <span
                          className={`text-xs ${hasStock(product) ? "text-green-600" : "text-red-500"}`}
                        >
                          {hasStock(product) ? "In Stock" : "Out of Stock"}
                        </span>
                        <Link
                          href={href}
                          className="mt-3 rounded-lg bg-primary py-2 text-center text-xs font-medium text-white!"
                        >
                          View Details
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {mobileFilter && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileFilter(false)}
          />
          <div className="absolute right-0 top-0 h-full w-[85%] max-w-sm overflow-y-auto bg-white p-5">
            <button
              aria-label="Close filters"
              onClick={() => setMobileFilter(false)}
              className="mb-4 ml-auto block rounded-full !bg-light-bg p-2 !text-secondary"
            >
              <X size={19} />
            </button>
            {renderFilters("mobile")}
          </div>
        </div>
      )}
    </main>
  );
}
