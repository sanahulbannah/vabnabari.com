
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  ArrowLeft,
  ArrowRight,
  Truck,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";

import { useCartStore } from "@/stores/cart-store";

const formatPrice = (price: number) =>
  `৳${price.toLocaleString("bn-BD")}`;

export default function CartPage() {
  const [coupon, setCoupon] = useState("");

  const carts = useCartStore((state) => state.carts);

  const increment = useCartStore(
    (state) => state.increaseQuantity
  );

  const decrement = useCartStore(
    (state) => state.decreaseQuantity
  );

  const removeProduct = useCartStore(
    (state) => state.removeItem
  );

  // Subtotal
  const subtotal = carts.reduce(
    (total, product) =>
      total + product.price * product.quantity,
    0
  );

  // Total Quantity
  const totalItems = carts.reduce(
    (total, product) => total + product.quantity,
    0
  );

  // Coupon এখনো Backend API দিয়ে যুক্ত করা হয়নি।
  // তাই এখানে কোনো ভুয়া Discount হিসাব করা হচ্ছে না।
  const discount = 0;

  const total = subtotal - discount;

  // Increase Quantity
  function handleIncrement(
    variantId: string,
    productId: string,
    sellingUnitId: string
  ) {
    increment(variantId, productId, sellingUnitId);
  }

  // Decrease Quantity
  function handleDecrement(
    variantId: string,
    productId: string,
    sellingUnitId: string
  ) {
    decrement(variantId, productId, sellingUnitId);
  }

  // Remove Product
  function handleRemove(
    variantId: string,
    productId: string,
    sellingUnitId: string
  ) {
    removeProduct(variantId, productId, sellingUnitId);
  }

  return (
    <main className="min-h-screen bg-[#FAFAFA]">

      {/* পেজ হেডার */}
      <section className="border-b border-gray-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div>
              <div className="flex items-center gap-2 text-sm text-text">
                <Link href="/" className="transition hover:text-primary">
                  হোম
                </Link>

                <span>/</span>

                <span className="text-primary">
                  শপিং কার্ট
                </span>
              </div>

              <h1 className="mt-4 text-3xl font-bold text-secondary sm:text-4xl">
                আপনার শপিং কার্ট
              </h1>

              <p className="mt-2 text-sm text-text">
                আপনার পছন্দের পণ্যগুলো এক জায়গায় দেখুন।
              </p>
            </div>

            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-light-bg text-primary">
              <ShoppingCart size={28} />
            </div>

          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

        {carts.length === 0 ? (

          /* খালি কার্ট */
          <div className="rounded-3xl border border-gray-100 bg-white px-5 py-16 text-center">

            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-light-bg text-primary">
              <ShoppingBag size={44} strokeWidth={1.5} />
            </div>

            <h2 className="mt-7 text-2xl font-bold text-secondary">
              আপনার কার্ট এখনো খালি!
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-text">
              এখনো কোনো পণ্য কার্টে যোগ করেননি।
              আমাদের পছন্দের পণ্যগুলো ঘুরে দেখুন এবং কেনাকাটা শুরু করুন।
            </p>

            <Link
              href="/shop"
              className="mt-7 inline-flex items-center gap-2 rounded-xl !bg-primary px-6 py-3 text-sm font-semibold !text-white transition hover:!bg-[#b93e30]"
            >
              কেনাকাটা শুরু করুন
              <ArrowRight size={17} />
            </Link>

          </div>

        ) : (

          <>

            {/* Cart Information */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">

              <p className="text-sm text-text">
                আপনার কার্টে{" "}
                <span className="font-bold text-primary">
                  {totalItems.toLocaleString("bn-BD")}টি পণ্য
                </span>{" "}
                রয়েছে।
              </p>

              <Link
                href="/shop"
                className="inline-flex items-center gap-2 text-sm font-semibold text-primary transition hover:text-[#b93e30]"
              >
                <ArrowLeft size={16} />
                কেনাকাটা চালিয়ে যান
              </Link>

            </div>

            <div className="grid items-start gap-7 lg:grid-cols-[1fr_380px]">

              {/* কার্টের পণ্য */}
              <div className="space-y-4">

                {/* Table Header */}
                <div className="hidden grid-cols-[1fr_120px_130px_100px_40px] gap-4 rounded-xl bg-white px-5 py-4 text-xs font-semibold text-text md:grid">

                  <span>পণ্যের বিবরণ</span>

                  <span className="text-center">
                    একক মূল্য
                  </span>

                  <span className="text-center">
                    পরিমাণ
                  </span>

                  <span className="text-center">
                    মোট মূল্য
                  </span>

                  <span></span>

                </div>

                {/* Cart Items */}
                {carts.map((product) => (

                  <div
                    key={`${product.productId}-${product.variantId}-${product.sellingUnitId}`}
                    className="rounded-2xl border border-gray-100 bg-white p-4 transition hover:shadow-sm sm:p-5"
                  >

                    <div className="grid gap-5 md:grid-cols-[1fr_120px_130px_100px_40px] md:items-center md:gap-4">

                      {/* Product Information */}
                      <div className="flex min-w-0 gap-4">

                        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-light-bg sm:h-28 sm:w-28">

                          {product.image ? (
                            <Image
                              src={product.image}
                              alt={product.name}
                              fill
                              sizes="112px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-xs text-gray-400">
                              ছবি নেই
                            </div>
                          )}

                        </div>

                        <div className="min-w-0 py-1">

                          <h3 className="line-clamp-2 text-sm font-bold leading-6 text-secondary sm:text-base">
                            {product.name}
                          </h3>

                          {product.variantName && (
                            <p className="mt-2 text-xs text-text">
                              অপশন: {product.variantName}
                            </p>
                          )}

                          <p className="mt-2 text-xs text-text">
                            বিক্রির একক: {product.sellingUnitId}
                          </p>

                          <p className="mt-2 text-xs text-green-600">
                            <span className="inline-block h-1.5 w-1.5 rounded-full bg-green-500"></span>
                            {" "}কার্টে যোগ করা হয়েছে
                          </p>

                          <button
                            type="button"
                            onClick={() =>
                              handleRemove(
                                product.variantId,
                                product.productId,
                                product.sellingUnitId
                              )
                            }
                            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-red-500 transition hover:text-red-700 md:hidden"
                          >
                            <Trash2 size={14} />
                            সরিয়ে ফেলুন
                          </button>

                        </div>
                      </div>

                      {/* Unit Price */}
                      <div className="flex items-center justify-between md:block md:text-center">

                        <span className="text-xs text-text md:hidden">
                          একক মূল্য
                        </span>

                        <p className="text-sm font-bold text-secondary">
                          {formatPrice(product.price)}
                        </p>

                      </div>

                      {/* Quantity */}
                      <div className="flex items-center justify-between md:block md:text-center">

                        <span className="text-xs text-text md:hidden">
                          পরিমাণ
                        </span>

                        <div className="flex items-center justify-center gap-3">

                          <button
                            type="button"
                            onClick={() =>
                              handleDecrement(
                                product.variantId,
                                product.productId,
                                product.sellingUnitId
                              )
                            }
                            disabled={product.quantity <= 1}
                            aria-label="পরিমাণ কমান"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 !bg-white !text-secondary transition hover:!border-primary hover:!text-primary disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Minus size={14} />
                          </button>

                          <span className="min-w-5 text-center text-sm font-semibold text-secondary">
                            {product.quantity.toLocaleString("bn-BD")}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              handleIncrement(
                                product.variantId,
                                product.productId,
                                product.sellingUnitId
                              )
                            }
                            aria-label="পরিমাণ বাড়ান"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 !bg-white !text-secondary transition hover:!border-primary hover:!text-primary"
                          >
                            <Plus size={14} />
                          </button>

                        </div>
                      </div>

                      {/* Total Price */}
                      <div className="flex items-center justify-between md:block md:text-center">

                        <span className="text-xs text-text md:hidden">
                          মোট মূল্য
                        </span>

                        <p className="text-sm font-bold text-primary">
                          {formatPrice(
                            product.price * product.quantity
                          )}
                        </p>

                      </div>

                      {/* Remove Product */}
                      <div className="hidden justify-center md:flex">

                        <button
                          type="button"
                          onClick={() =>
                            handleRemove(
                              product.variantId,
                              product.productId,
                              product.sellingUnitId
                            )
                          }
                          aria-label="পণ্য সরিয়ে ফেলুন"
                          className="flex h-9 w-9 items-center justify-center rounded-lg !bg-white !text-gray-400 transition hover:!bg-red-50 hover:!text-red-500"
                        >
                          <Trash2 size={17} />
                        </button>

                      </div>

                    </div>
                  </div>

                ))}

                {/* Continue Shopping */}
                <div className="flex justify-end pt-2">

                  <Link
                    href="/shop"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-primary transition hover:text-[#b93e30]"
                  >
                    <ArrowLeft size={16} />
                    আরও পণ্য কিনুন
                  </Link>

                </div>

              </div>

              {/* Order Summary */}
              <aside className="space-y-5 lg:sticky lg:top-24">

                <div className="rounded-2xl border border-gray-100 bg-white p-5 sm:p-6">

                  <h2 className="text-lg font-bold text-secondary">
                    অর্ডারের সারাংশ
                  </h2>

                  {/* Price Details */}
                  <div className="mt-6 space-y-4">

                    <div className="flex items-center justify-between text-sm">

                      <span className="text-text">
                        পণ্যের মূল্য
                      </span>

                      <span className="font-semibold text-secondary">
                        {formatPrice(subtotal)}
                      </span>

                    </div>

                    {discount > 0 && (
                      <div className="flex items-center justify-between text-sm">

                        <span className="text-green-600">
                          কুপন ছাড়
                        </span>

                        <span className="font-semibold text-green-600">
                          -{formatPrice(discount)}
                        </span>

                      </div>
                    )}

                    <div className="border-t border-dashed border-gray-200 pt-4">

                      <div className="flex items-center justify-between">

                        <span className="font-bold text-secondary">
                          সর্বমোট
                        </span>

                        <span className="text-xl font-bold text-primary">
                          {formatPrice(total)}
                        </span>

                      </div>

                    </div>

                  </div>

                  {/* Checkout */}
                  <Link
                    href="/checkout"
                    className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl !bg-primary px-5 py-4 text-sm font-bold !text-white transition hover:!bg-[#b93e30]"
                  >
                    অর্ডার সম্পন্ন করুন
                    <ArrowRight size={18} />
                  </Link>

                  <p className="mt-3 text-center text-xs leading-5 text-text">
                    পরবর্তী ধাপে আপনার ডেলিভারি তথ্য দিতে পারবেন।
                  </p>

                </div>

                {/* Services */}
                <div className="rounded-2xl border border-gray-100 bg-white p-5">

                  <div className="flex items-center gap-3">

                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-light-bg text-primary">
                      <Truck size={20} />
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold text-secondary">
                        নিরাপদ ডেলিভারি
                      </h3>

                      <p className="mt-1 text-xs text-text">
                        আপনার ঠিকানায় পণ্য পৌঁছে দেওয়া হবে।
                      </p>
                    </div>

                  </div>

                  <div className="my-4 border-t border-gray-100" />

                  <div className="flex items-center gap-3">

                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-light-bg text-primary">
                      <ShieldCheck size={20} />
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold text-secondary">
                        নিরাপদ কেনাকাটা
                      </h3>

                      <p className="mt-1 text-xs text-text">
                        নিশ্চিন্তে আপনার পছন্দের পণ্য কিনুন।
                      </p>
                    </div>

                  </div>

                </div>

              </aside>

            </div>
          </>
        )}

      </section>
    </main>
  );
}
