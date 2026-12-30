
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Heart,
  ShoppingCart,
  Trash2,
  ArrowRight,
  ShoppingBag,
  Check,
  X,
} from "lucide-react";

import { useWishStore } from "@/stores/wishStore";
import { useCartStore } from "@/stores/cart-store";

const formatPrice = (price: number) =>
  `৳${price.toLocaleString("bn-BD")}`;

export default function WishlistPage() {
  const [notice, setNotice] = useState("");

  // Wishlist Store
  const wishlists = useWishStore((state) => state.wishs);
  const removeFromWish = useWishStore(
    (state) => state.removeFromWish
  );
  const clearWishlist = useWishStore((state) => state.clearWish);

  // Cart Store
  const carts = useCartStore((state) => state.carts);
  const addToCartStore = useCartStore((state) => state.addToCart);

  // Wishlist থেকে পণ্য সরানো
  const removeProduct = (
    productId: string,
    variantId: string
  ) => {
    removeFromWish(productId, variantId);
    setNotice("পণ্যটি পছন্দের তালিকা থেকে সরানো হয়েছে।");
  };

  // Wishlist খালি করা
  const handleClearWishlist = () => {
    clearWishlist();
    setNotice("আপনার পছন্দের তালিকা খালি করা হয়েছে।");
  };

  // Cart-এ পণ্য যোগ করা
  const handleAddToCart = (product: (typeof wishlists)[number]) => {
    const alreadyAdded = carts.some(
      (item) =>
        item.productId === product.productId &&
        item.variantId === product.variantId
    );

    if (alreadyAdded) {
      setNotice("পণ্যটি ইতোমধ্যে আপনার কার্টে রয়েছে।");
      return;
    }

    if (!product.sellingUnitId) {
      setNotice("এই পণ্যের বিক্রির একক নির্বাচন করতে প্রোডাক্ট পেজে যান।");
      return;
    }

    addToCartStore({
      productId: product.productId,
      variantId: product.variantId,
      sellingUnitId: product.sellingUnitId,
      name: product.name,
      variantName: product.variantName,
      price: Number(product.price),
      image: product.image,
      quantity: 1,
    });

    setNotice(`${product.name} কার্টে যোগ করা হয়েছে।`);
  };

  return (
    <main className="min-h-screen bg-[#FAFAFA]">
      {/* Page Header */}
      <section className="border-b border-gray-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-sm text-text">
                <Link
                  href="/"
                  className="transition hover:text-primary"
                >
                  হোম
                </Link>

                <span>/</span>

                <span className="text-primary">
                  পছন্দের পণ্য
                </span>
              </div>

              <h1 className="mt-4 text-3xl font-bold text-secondary sm:text-4xl">
                আমার পছন্দের পণ্য
              </h1>

              <p className="mt-2 text-sm text-text">
                আপনার পছন্দের পণ্যগুলো এখানে সংরক্ষণ করুন।
              </p>
            </div>

            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-light-bg text-primary">
              <Heart size={28} />
            </div>
          </div>
        </div>
      </section>

      {/* Wishlist Section */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Notice */}
        {notice && (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-700">
            <div className="flex items-center gap-2">
              <Check size={18} />
              <span>{notice}</span>
            </div>

            <button
              onClick={() => setNotice("")}
              aria-label="বার্তা বন্ধ করুন"
              className="!bg-transparent !text-green-700"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* Empty Wishlist */}
        {wishlists.length === 0 ? (
          <div className="rounded-3xl border border-gray-100 bg-white px-5 py-16 text-center">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-light-bg text-primary">
              <Heart size={44} strokeWidth={1.5} />
            </div>

            <h2 className="mt-7 text-2xl font-bold text-secondary">
              আপনার পছন্দের তালিকা খালি!
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-text">
              এখনো কোনো পণ্য পছন্দের তালিকায় যোগ করেননি।
              পছন্দের পণ্যগুলো খুঁজে নিয়ে এখানে সংরক্ষণ করুন।
            </p>

            <Link
              href="/shop"
              className="mt-7 inline-flex items-center gap-2 rounded-xl !bg-primary px-6 py-3 text-sm font-semibold !text-white transition hover:!bg-[#b93e30]"
            >
              পণ্য দেখতে যান
              <ArrowRight size={17} />
            </Link>
          </div>
        ) : (
          <>
            {/* Wishlist Header */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-text">
                আপনার পছন্দের তালিকায়{" "}
                <span className="font-bold text-primary">
                  {wishlists.length.toLocaleString("bn-BD")}টি
                  পণ্য
                </span>{" "}
                রয়েছে।
              </p>

              <button
                onClick={handleClearWishlist}
                className="inline-flex items-center gap-2 rounded-lg !bg-white px-3 py-2 text-sm font-medium !text-red-500 transition hover:!bg-red-50"
              >
                <Trash2 size={16} />
                সব পণ্য সরান
              </button>
            </div>

            {/* Product Grid */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {wishlists.map((product) => {
                const isInCart = carts.some(
                  (item) =>
                    item.productId === product.productId &&
                    item.variantId === product.variantId
                );

                return (
                  <div
                    key={`${product.productId}-${product.variantId}`}
                    className="group overflow-hidden rounded-2xl border border-gray-100 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                  >
                    {/* Product Image */}
                    <div className="relative aspect-square overflow-hidden bg-light-bg">
                      {product.image ? (
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          className="object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-primary">
                          <ShoppingBag size={48} strokeWidth={1.2} />
                        </div>
                      )}

                      {/* Remove Wishlist */}
                      <button
                        onClick={() =>
                          removeProduct(
                            product.productId,
                            product.variantId
                          )
                        }
                        aria-label="পছন্দের তালিকা থেকে সরান"
                        className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full !bg-white !text-red-500 shadow-md transition hover:!bg-red-50"
                      >
                        <Heart size={18} fill="currentColor" />
                      </button>
                    </div>

                    {/* Product Information */}
                    <div className="p-4">
                      <p className="text-xs text-text">
                        {product.variantName}
                      </p>

                      <h3 className="mt-2 line-clamp-2 min-h-12 text-sm font-bold leading-6 text-secondary transition group-hover:text-primary">
                        {product.name}
                      </h3>

                      {/* Price */}
                      <div className="mt-3">
                        <span className="text-lg font-bold text-primary">
                          {formatPrice(Number(product.price))}
                        </span>
                      </div>

                      {/* Variant */}
                      <div className="mt-3 flex items-center gap-2 text-xs text-text">
                        <span className="rounded-md bg-light-bg px-2 py-1 text-primary">
                          ভ্যারিয়েন্ট: {product.variantName}
                        </span>
                      </div>

                      {/* Buttons */}
                      <div className="mt-5 flex gap-2">
                        <button
                          onClick={() => handleAddToCart(product)}
                          disabled={isInCart}
                          className="flex flex-1 items-center justify-center gap-2 rounded-xl !bg-primary px-3 py-3 text-xs font-semibold !text-white transition hover:!bg-[#b93e30] disabled:cursor-not-allowed disabled:!bg-gray-300"
                        >
                          {isInCart ? (
                            <>
                              <Check size={16} />
                              কার্টে যোগ হয়েছে
                            </>
                          ) : (
                            <>
                              <ShoppingCart size={16} />
                              কার্টে যোগ করুন
                            </>
                          )}
                        </button>

                        <button
                          onClick={() =>
                            removeProduct(
                              product.productId,
                              product.variantId
                            )
                          }
                          aria-label="পণ্য সরান"
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white! text-gray-500! transition hover:border-red-200! hover:bg-red-50! hover:text-red-500!"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Section */}
            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-light-bg p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-primary">
                  <ShoppingBag size={23} />
                </div>

                <div>
                  <h3 className="font-bold text-secondary">
                    আরও পণ্য খুঁজছেন?
                  </h3>

                  <p className="mt-1 text-xs text-text">
                    আমাদের নতুন পণ্যগুলো ঘুরে দেখুন।
                  </p>
                </div>
              </div>

              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-xl bg-primary! px-5 py-3 text-sm font-semibold text-white! transition hover:bg-[#b93e30]!"
              >
                সব পণ্য দেখুন
                <ArrowRight size={17} />
              </Link>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
