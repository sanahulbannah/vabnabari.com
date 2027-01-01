
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingCart } from "lucide-react";
import { toast } from "react-toastify";

import {
  getImages,
  inStockVariant,
  type Product,
} from "@/types/products";

import { useCartStore } from "@/stores/cart-store";
import { useWishStore } from "@/stores/wishStore";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

export default function ProductParent() {
  const [productlist, setProductlist] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const addToCart = useCartStore((state) => state.addToCart);

  const wishs = useWishStore((state) => state.wishs);
  const addToWish = useWishStore((state) => state.addToWish);
  const removeFromWish = useWishStore((state) => state.removeFromWish);

  useEffect(() => {
    const getProduct = async () => {
      try {
        const res = await fetch(`${API_URL}/products`);
        const result = await res.json();

        if (!res.ok || !result.success) {
          throw new Error(result.message || "Products load করা যায়নি");
        }

        const products = (result.data ?? [])
          .filter(
            (product: Product) =>
              product.status === true
          )
          .slice(0, 4);

        setProductlist(products);
      } catch (error) {
        console.error("Product loading error:", error);
        setProductlist([]);
      } finally {
        setLoading(false);
      }
    };

    getProduct();
  }, []);

  const handleAddToCart = (product: Product) => {
    const variants = product.productVariantByProductId ?? [];

    const variant =
      variants.find((item) => inStockVariant(item)) ?? null;

    if (!variant) {
      toast.error("এই পণ্যটি বর্তমানে স্টকে নেই");
      return;
    }

    const sellingUnit =
      variant.variantSellingUnitByVariantId?.find(
        (item) => item.status !== false && item.isDefault,
      ) ??
      variant.variantSellingUnitByVariantId?.find(
        (item) => item.status !== false,
      ) ??
      null;

    if (!sellingUnit) {
      toast.error("পণ্যের বিক্রয় একক পাওয়া যায়নি");
      return;
    }

    const quantity = Number(sellingUnit.minQuantity ?? 1);

    const stock = Number(variant.stockQuantity ?? 0);
    const reservedStock = Number(variant.reservedQuantity ?? 0);
    const conversionFactor = Number(sellingUnit.conversionFactor ?? 1);

    const availableStock = Math.max(0, stock - reservedStock);

    const maxQuantity =
      conversionFactor > 0
        ? Math.floor(availableStock / conversionFactor)
        : 0;

    if (
      quantity <= 0 ||
      quantity > maxQuantity ||
      (sellingUnit.maxQuantity != null &&
        quantity > Number(sellingUnit.maxQuantity))
    ) {
      toast.error("এই পণ্যটি বর্তমানে পর্যাপ্ত স্টকে নেই");
      return;
    }

    const price = Number(
      sellingUnit.salePrice ?? sellingUnit.regularPrice,
    );

    const variantName =
      variant.name ?? variant.sku ?? "সাধারণ";

    const images = getImages(product);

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
      toast.success("কার্টে যোগ করা হয়েছে");
    } else {
      toast.error("কার্টে যোগ করা যায়নি");
    }
  };

  const handleWishlist = (product: Product) => {
    const variants = product.productVariantByProductId ?? [];

    const variant =
      variants.find((item) => inStockVariant(item)) ?? null;

    if (!variant) {
      toast.error("এই পণ্যের কোনো অপশন পাওয়া যাচ্ছে না");
      return;
    }

    const sellingUnit =
      variant.variantSellingUnitByVariantId?.find(
        (item) => item.status !== false && item.isDefault,
      ) ??
      variant.variantSellingUnitByVariantId?.find(
        (item) => item.status !== false,
      ) ??
      null;

    const wished = wishs.some(
      (item) =>
        item.productId === String(product.id) &&
        item.variantId === String(variant.id),
    );

    if (wished) {
      removeFromWish(
        String(product.id),
        String(variant.id),
      );

      toast.success("Wishlist থেকে সরানো হয়েছে");
      return;
    }

    const price = Number(
      sellingUnit?.salePrice ?? sellingUnit?.regularPrice ?? 0,
    );

    const images = getImages(product);

    addToWish({
      productId: String(product.id),
      variantId: String(variant.id),
      sellingUnitId: sellingUnit
        ? String(sellingUnit.id)
        : undefined,
      name: product.name,
      variantName: variant.name ?? variant.sku ?? "সাধারণ",
      price,
      image: images[0] ?? "",
    });

    toast.success("Wishlist-এ যোগ করা হয়েছে");
  };

  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-80 animate-pulse rounded-2xl bg-gray-100"
          />
        ))}
      </div>
    );
  }

  if (productlist.length === 0) {
    return (
      <div className="py-12 text-center text-gray-500">
        বর্তমানে কোনো Featured Product পাওয়া যায়নি।
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {productlist.map((product) => {
        const variant =
          product.productVariantByProductId?.find((item) =>
            inStockVariant(item),
          ) ?? null;

        const sellingUnit =
          variant?.variantSellingUnitByVariantId?.find(
            (item) => item.status !== false && item.isDefault,
          ) ??
          variant?.variantSellingUnitByVariantId?.find(
            (item) => item.status !== false,
          ) ??
          null;

        const price = Number(
          sellingUnit?.salePrice ?? sellingUnit?.regularPrice ?? 0,
        );

        const oldPrice = Number(sellingUnit?.regularPrice ?? 0);

        const discount =
          oldPrice > price
            ? Math.round(((oldPrice - price) / oldPrice) * 100)
            : 0;

        const images = getImages(product);
        const image = images[0];

        const wished = wishs.some(
          (item) =>
            item.productId === String(product.id) &&
            item.variantId === String(variant?.id),
        );

        const available = Boolean(
          variant &&
          sellingUnit &&
          inStockVariant(variant),
        );

        return (
          <div
            key={product.id}
            className="group overflow-hidden rounded-2xl border border-gray-100 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl"
          >
            <div className="relative h-44 overflow-hidden bg-gray-100 sm:h-60">
              {image ? (
                <Image
                  src={image}
                  alt={product.name}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className="object-cover transition duration-500 group-hover:scale-110"
                  unoptimized
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-gray-400">
                  কোনো ছবি নেই
                </div>
              )}

              {discount > 0 && (
                <span className="absolute left-3 top-3 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
                  -{discount}%
                </span>
              )}

              <button
                type="button"
                aria-label="Add to wishlist"
                aria-pressed={wished}
                onClick={() => handleWishlist(product)}
                className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow transition hover:bg-emerald-600 hover:text-white ${
                  wished ? "text-red-500" : "text-gray-600"
                }`}
              >
                <Heart
                  size={17}
                  fill={wished ? "currentColor" : "none"}
                />
              </button>

              <Link
                href={`/shop/${product.slug}`}
                className="absolute bottom-3 left-3 right-3 translate-y-3 rounded-lg bg-white py-2.5 text-center text-sm font-semibold text-gray-800 opacity-0 shadow transition group-hover:translate-y-0 group-hover:opacity-100"
              >
                Quick View
              </Link>
            </div>

            <div className="p-3 sm:p-4">
              <p className="mb-1 text-xs font-medium text-emerald-600">
                {product.category?.name}
              </p>

              <Link href={`/shop/${product.slug}`}>
                <h3 className="line-clamp-1 text-sm font-semibold text-gray-800 hover:text-emerald-600">
                  {product.name}
                </h3>
              </Link>

              <div className="mt-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-base font-bold text-gray-900 sm:text-lg">
                    ৳{price.toLocaleString("en-IN")}
                  </span>

                  {discount > 0 && (
                    <span className="ml-1 block text-xs text-gray-400 line-through sm:inline">
                      ৳{oldPrice.toLocaleString("en-IN")}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  aria-label="Add to cart"
                  disabled={!available}
                  onClick={() => handleAddToCart(product)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition hover:bg-emerald-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ShoppingCart size={17} />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
