
/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { toast } from "react-toastify";

import {
  getImages,
  inStockVariant,
  type Product,
} from "@/types/products";

import { useCartStore } from "@/stores/cart-store";
import { useWishStore } from "@/stores/wishStore";

import {
  Heart,
  ShoppingCart,
  Minus,
  Plus,
  ChevronLeft,
  ChevronRight,
  Check,
  Package,
  Truck,
  ShieldCheck,
} from "lucide-react";

type Props = {
  product: Product;
};

export default function ProductView({ product }: Props) {
  const images = getImages(product);
  const variants = product.productVariantByProductId ?? [];
  const initialVariant =
    variants.find((item) => inStockVariant(item)) ?? variants[0] ?? null;
  const initialSellingUnit =
    initialVariant?.variantSellingUnitByVariantId?.find(
      (item) => item.status !== false && item.isDefault,
    ) ??
    initialVariant?.variantSellingUnitByVariantId?.find(
      (item) => item.status !== false,
    ) ??
    null;

  const [slide, setSlide] = useState(0);
  const [quantity, setQuantity] = useState(
    Number(initialSellingUnit?.minQuantity ?? 1),
  );

  const [selectedVariant, setSelectedVariant] = useState(initialVariant);

  const [selectedSellingUnitId, setSelectedSellingUnitId] = useState(() => {
    return initialSellingUnit ? String(initialSellingUnit.id) : "";
  });

  const addToCart = useCartStore((state) => state.addToCart);

  const wishs = useWishStore((state) => state.wishs);
  const addToWish = useWishStore((state) => state.addToWish);
  const removeFromWish = useWishStore((state) => state.removeFromWish);

  const variant = selectedVariant;



  const sellingUnits =
    variant?.variantSellingUnitByVariantId?.filter(
      (item) => item.status !== false,
    ) ?? [];

  const selectedSellingUnit =
    sellingUnits.find(
      (item) => String(item.id) === selectedSellingUnitId,
    ) ??
    sellingUnits.find((item) => item.isDefault) ??
    sellingUnits[0] ??
    null;

  const sellingUnit = selectedSellingUnit;

  const price = sellingUnit
    ? Number(
        sellingUnit.salePrice ?? sellingUnit.regularPrice,
      )
    : 0;

  const regularPrice = Number(
    sellingUnit?.regularPrice ?? 0,
  );

  const stock = Number(variant?.stockQuantity ?? 0);
  const reservedStock = Number(variant?.reservedQuantity ?? 0);

  const availableBaseStock = Math.max(
    0,
    stock - reservedStock,
  );

  const conversionFactor = Number(
    sellingUnit?.conversionFactor ?? 1,
  );

  const minQuantity = Number(
    sellingUnit?.minQuantity ?? 1,
  );

  const quantityStep = Number(
    sellingUnit?.quantityStep ?? 1,
  );

  const stockMaxQuantity =
    conversionFactor > 0
      ? Math.floor(availableBaseStock / conversionFactor)
      : 0;

  const configuredMaxQuantity = Number(
    sellingUnit?.maxQuantity ?? Number.POSITIVE_INFINITY,
  );

  const maxQuantity = Math.min(stockMaxQuantity, configuredMaxQuantity);

  const available = Boolean(
    variant &&
    variant.status !== false &&
    inStockVariant(variant) &&
    sellingUnit &&
    conversionFactor > 0 &&
    maxQuantity >= minQuantity,
  );

  const variantName =
    variant?.name ?? variant?.sku ?? "সাধারণ";

  const wished = wishs.some(
    (item) =>
      item.productId === String(product.id) &&
      item.variantId === String(variant?.id),
  );

  // ========================================
  // HELPERS
  // ========================================

  const formatPrice = (value: number) =>
    new Intl.NumberFormat("bn-BD", {
      maximumFractionDigits: 2,
    }).format(value);

  const getFirstSellingUnit = (
    item: (typeof variants)[number],
  ) => {
    return (
      item.variantSellingUnitByVariantId?.find(
        (unit) => unit.status !== false,
      ) ?? null
    );
  };

  // ========================================
  // ADD TO CART
  // ========================================

  const handleAddToCart = () => {
    if (!variant) {
      toast.error("আগে একটি অপশন নির্বাচন করুন");
      return;
    }

    if (!sellingUnit) {
      toast.error("আগে একটি বিক্রয় একক নির্বাচন করুন");
      return;
    }

    if (!available) {
      toast.error("এই পণ্যটি বর্তমানে পর্যাপ্ত স্টকে নেই");
      return;
    }

    if (quantity < minQuantity) {
      toast.error(
        `সর্বনিম্ন ${formatPrice(minQuantity)} ${sellingUnit.label} অর্ডার করতে হবে`,
      );
      return;
    }

    if (quantity > maxQuantity) {
      toast.error(
        `সর্বোচ্চ ${formatPrice(maxQuantity)} ${sellingUnit.label} অর্ডার করতে পারবেন`,
      );
      return;
    }

    const remainder =
      (quantity - minQuantity) % quantityStep;

    if (Math.abs(remainder) > 0.000001) {
      toast.error(
        `প্রতি ধাপে ${formatPrice(quantityStep)} করে পরিমাণ নির্বাচন করুন`,
      );
      return;
    }

    const success = addToCart({
      productId: String(product.id),
      variantId: String(variant.id),
      sellingUnitId: String(sellingUnit.id),

      name: product.name,
      variantName,

      price,
      image: images[0] ?? "",
      quantity,
    });

    if (success) {
      toast.success(
        `${formatPrice(quantity)} ${sellingUnit.label} কার্টে যোগ হয়েছে`,
      );
    } else {
      toast.error("কার্টে যোগ করা যায়নি");
    }
  };

  // ========================================
  // WISHLIST
  // ========================================

  const handleWishlist = () => {
    if (!variant) {
      toast.error("আগে একটি অপশন নির্বাচন করুন");
      return;
    }

    if (wished) {
      removeFromWish(
        String(product.id),
        String(variant.id),
      );
      return;
    }

    addToWish({
      productId: String(product.id),
      variantId: String(variant.id),
      sellingUnitId: sellingUnit ? String(sellingUnit.id) : undefined,
      name: product.name,
      variantName,
      price,
      image: images[0] ?? "",
    });

    toast.success("Wishlist-এ যোগ করা হয়েছে");
  };

  // ========================================
  // VARIANT CHANGE
  // ========================================

  const handleVariantChange = (
    item: (typeof variants)[number],
  ) => {
    setSelectedVariant(item);

    const firstUnit =
      item.variantSellingUnitByVariantId?.find(
        (unit) => unit.status !== false && unit.isDefault,
      ) ?? getFirstSellingUnit(item);

    setSelectedSellingUnitId(
      firstUnit ? String(firstUnit.id) : "",
    );

    setQuantity(
      Number(firstUnit?.minQuantity ?? 1),
    );
  };

  // ========================================
  // SELLING UNIT CHANGE
  // ========================================

  const handleSellingUnitChange = (id: string) => {
    const unit = sellingUnits.find(
      (item) => String(item.id) === id,
    );

    if (!unit) return;

    setSelectedSellingUnitId(id);
    setQuantity(Number(unit.minQuantity ?? 1));
  };

  // ========================================
  // QUANTITY
  // ========================================

  const decreaseQuantity = () => {
    if (!sellingUnit) return;

    setQuantity((prev) => {
      const next = prev - quantityStep;

      return Math.max(minQuantity, Number(next.toFixed(4)));
    });
  };

  const increaseQuantity = () => {
    if (!sellingUnit) return;

    setQuantity((prev) => {
      const next = prev + quantityStep;

      if (next > maxQuantity) {
        toast.info("এর বেশি স্টক নেই");
        return prev;
      }

      return Number(next.toFixed(4));
    });
  };

  // ========================================
  // IMAGE SLIDER
  // ========================================

  const previousImage = () => {
    setSlide((prev) =>
      prev === 0 ? images.length - 1 : prev - 1,
    );
  };

  const nextImage = () => {
    setSlide((prev) =>
      prev === images.length - 1 ? 0 : prev + 1,
    );
  };

  const activeImage = images[slide] ?? images[0];

  // ========================================
  // UI
  // ========================================

  return (
    <section className="w-full bg-white py-8 md:py-12">
      <div className="mx-auto max-w-7xl px-4">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12">

          {/* Product Images */}
          <div className="space-y-4">
            <div className="group relative overflow-hidden rounded-2xl bg-[#FFF5F2]">
              {images.length > 0 ? (
                <img
                  src={activeImage}
                  alt={product.name}
                  className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="flex aspect-square items-center justify-center text-[#555555]">
                  কোনো ছবি নেই
                </div>
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={previousImage}
                    aria-label="আগের ছবি"
                    className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#D64E3D] shadow-md transition hover:bg-[#D64E3D] hover:text-white"
                  >
                    <ChevronLeft size={22} />
                  </button>

                  <button
                    type="button"
                    onClick={nextImage}
                    aria-label="পরের ছবি"
                    className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#D64E3D] shadow-md transition hover:bg-[#D64E3D] hover:text-white"
                  >
                    <ChevronRight size={22} />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={handleWishlist}
                aria-label="Wishlist"
                aria-pressed={wished}
                className={`absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-md transition ${
                  wished
                    ? "text-[#D64E3D]"
                    : "text-[#555555] hover:text-[#D64E3D]"
                }`}
              >
                <Heart
                  size={21}
                  fill={wished ? "currentColor" : "none"}
                />
              </button>
            </div>

            {/* Thumbnails */}
            {images.length > 1 && (
              <div className="flex flex-wrap gap-3">
                {images.map((image, index) => (
                  <button
                    type="button"
                    key={`${image}-${index}`}
                    onClick={() => setSlide(index)}
                    className={`h-20 w-20 overflow-hidden rounded-xl border-2 transition ${
                      slide === index
                        ? "border-[#D64E3D]"
                        : "border-gray-200 hover:border-[#D64E3D]/50"
                    }`}
                  >
                    <img
                      src={image}
                      alt={`${product.name} ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Information */}
          <div className="flex flex-col">

            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#FFF5F2] px-3 py-1 text-xs font-semibold text-[#D64E3D]">
                Vabna Bari
              </span>

              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  available
                    ? "bg-green-50 text-green-700"
                    : "bg-red-50 text-red-600"
                }`}
              >
                {available ? "স্টকে আছে" : "স্টকে নেই"}
              </span>
            </div>

            <h1 className="text-2xl font-bold leading-relaxed text-black md:text-3xl">
              {product.name}
            </h1>

            {/* Price */}
            <div className="mt-5 flex items-center gap-3">
              <span className="text-3xl font-bold text-[#D64E3D]">
                ৳{formatPrice(price)}
              </span>

              {regularPrice > price && (
                <span className="text-lg text-gray-400 line-through">
                  ৳{formatPrice(regularPrice)}
                </span>
              )}

              {sellingUnit && (
                <span className="text-sm text-[#555555]">
                  / {sellingUnit.label}
                </span>
              )}
            </div>

            <div className="my-6 border-t border-gray-100" />

            {/* Variant Selection */}
            {variants.length > 0 && (
              <div>
                <h3 className="mb-3 font-semibold text-black">
                  পছন্দের অপশন নির্বাচন করুন
                </h3>

                <div className="flex flex-wrap gap-3">
                  {variants.map((item) => {
                    const isSelected = variant?.id === item.id;
                    const isAvailable = inStockVariant(item);

                    const itemLabel =
                      item.name ?? item.sku ?? `অপশন ${item.id}`;

                    return (
                      <button
                        type="button"
                        key={String(item.id)}
                        disabled={!isAvailable}
                        onClick={() => handleVariantChange(item)}
                        className={`relative rounded-xl border px-4 py-3 text-sm font-medium transition ${
                          isSelected
                            ? "border-[#D64E3D] bg-[#FFF5F2] text-[#D64E3D]"
                            : "border-gray-200 text-[#555555] hover:border-[#D64E3D]"
                        } ${
                          !isAvailable
                            ? "cursor-not-allowed opacity-40"
                            : ""
                        }`}
                      >
                        {itemLabel}

                        {isSelected && (
                          <Check
                            size={14}
                            className="absolute -right-1 -top-1 rounded-full bg-[#D64E3D] p-0.5 text-white"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Selling Unit Selection */}
            {sellingUnits.length > 0 && (
              <div className="mt-6">
                <h3 className="mb-3 font-semibold text-black">
                  বিক্রির একক নির্বাচন করুন
                </h3>

                <div className="flex flex-wrap gap-3">
                  {sellingUnits.map((item) => {
                    const isSelected =
                      String(item.id) ===
                      String(sellingUnit?.id);

                    const unitPrice = Number(
                      item.salePrice ?? item.regularPrice,
                    );

                    return (
                      <button
                        type="button"
                        key={String(item.id)}
                        onClick={() =>
                          handleSellingUnitChange(String(item.id))
                        }
                        className={`relative rounded-xl border px-4 py-3 text-left transition ${
                          isSelected
                            ? "border-[#D64E3D] bg-[#FFF5F2] text-[#D64E3D]"
                            : "border-gray-200 text-[#555555] hover:border-[#D64E3D]"
                        }`}
                      >
                        <span className="block text-sm font-semibold">
                          {item.label}
                        </span>

                        <span className="mt-1 block text-xs">
                          ৳{formatPrice(unitPrice)}
                        </span>

                        {isSelected && (
                          <Check
                            size={14}
                            className="absolute -right-1 -top-1 rounded-full bg-[#D64E3D] p-0.5 text-white"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Stock */}
            {variant && sellingUnit && (
              <div className="mt-4 space-y-1 text-sm text-[#555555]">
                <p>
                  মজুদ আছে:{" "}
                  <span className="font-semibold text-black">
                    {formatPrice(maxQuantity)} {sellingUnit.label}
                  </span>
                </p>

                <p className="text-xs text-gray-500">
                  প্রতি {sellingUnit.label} =
                  {" "}
                  {formatPrice(conversionFactor)} বেস ইউনিট
                </p>
              </div>
            )}

            {/* Quantity */}
            <div className="mt-7">
              <h3 className="mb-3 font-semibold text-black">
                পরিমাণ নির্বাচন করুন
              </h3>

              <div className="flex w-fit items-center overflow-hidden rounded-xl border border-gray-200">
                <button
                  type="button"
                  disabled={
                    !available ||
                    quantity <= minQuantity
                  }
                  onClick={decreaseQuantity}
                  className="flex h-12 w-12 items-center justify-center text-[#555555] transition hover:bg-[#FFF5F2] hover:text-[#D64E3D] disabled:opacity-40"
                >
                  <Minus size={17} />
                </button>

                <span className="flex h-12 min-w-14 items-center justify-center border-x border-gray-200 px-3 font-semibold text-black">
                  {formatPrice(quantity)}
                </span>

                <button
                  type="button"
                  disabled={
                    !available ||
                    quantity + quantityStep > maxQuantity
                  }
                  onClick={increaseQuantity}
                  className="flex h-12 w-12 items-center justify-center text-[#555555] transition hover:bg-[#FFF5F2] hover:text-[#D64E3D] disabled:opacity-40"
                >
                  <Plus size={17} />
                </button>
              </div>

              {sellingUnit && (
                <p className="mt-2 text-xs text-gray-500">
                  সর্বনিম্ন: {formatPrice(minQuantity)}
                  {" | "}
                  প্রতি ধাপ: {formatPrice(quantityStep)}
                  {" "}
                  {sellingUnit.label}
                </p>
              )}
            </div>

            {/* Total */}
            <div className="mt-6 flex items-center justify-between rounded-xl bg-[#FFF5F2] p-4">
              <span className="font-medium text-[#555555]">
                মোট মূল্য
              </span>

              <span className="text-xl font-bold text-[#D64E3D]">
                ৳{formatPrice(price * quantity)}
              </span>
            </div>

            {/* Actions */}
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!available}
                className="flex h-14 items-center justify-center gap-2 rounded-xl bg-[#D64E3D] px-5 font-semibold text-white transition hover:bg-[#BD3F30] disabled:cursor-not-allowed disabled:bg-gray-300"
              >
                <ShoppingCart size={20} />
                কার্টে যোগ করুন
              </button>

              <button
                type="button"
                onClick={handleWishlist}
                className={`flex h-14 items-center justify-center gap-2 rounded-xl border font-semibold transition ${
                  wished
                    ? "border-[#D64E3D]/30 bg-[#FFF5F2] text-[#D64E3D]"
                    : "border-gray-200 text-[#555555] hover:border-[#D64E3D] hover:text-[#D64E3D]"
                }`}
              >
                <Heart
                  size={20}
                  fill={wished ? "currentColor" : "none"}
                />
                {wished ? "Wishlist-এ আছে" : "Wishlist-এ রাখুন"}
              </button>
            </div>

            {/* Services */}
            <div className="mt-8 grid grid-cols-1 gap-4 border-t border-gray-100 pt-6 sm:grid-cols-3">
              <div className="flex items-center gap-3">
                <Truck
                  className="shrink-0 text-[#D64E3D]"
                  size={23}
                />

                <div>
                  <p className="text-sm font-semibold text-black">
                    দ্রুত ডেলিভারি
                  </p>

                  <p className="text-xs text-[#555555]">
                    সারা বাংলাদেশে
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <ShieldCheck
                  className="shrink-0 text-[#D64E3D]"
                  size={23}
                />

                <div>
                  <p className="text-sm font-semibold text-black">
                    নিরাপদ কেনাকাটা
                  </p>

                  <p className="text-xs text-[#555555]">
                    নিশ্চিন্তে অর্ডার
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Package
                  className="shrink-0 text-[#D64E3D]"
                  size={23}
                />

                <div>
                  <p className="text-sm font-semibold text-black">
                    মানসম্মত পণ্য
                  </p>

                  <p className="text-xs text-[#555555]">
                    যত্নসহকারে প্যাকেজিং
                  </p>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
