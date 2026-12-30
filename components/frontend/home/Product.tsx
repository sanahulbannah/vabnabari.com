"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Heart, ShoppingCart, Star } from "lucide-react";
import { Product } from "./ProductParent";
import { useCartStore } from "@/stores/cart-store";
import { useWishStore } from "@/stores/wishStore";

type ProductCardProps = {
  product: Product;
};

export default function ProductCard({ product }: ProductCardProps) {
  const addToCart = useCartStore((state) => state.addToCart);
  const addToWish = useWishStore((state) => state.addToWish);

  const variant = product.productVariantByProductId?.[0];
  const sellingUnit = variant?.variantSellingUnitByVariantId?.[0];

  const price = Number(
    product.price ?? sellingUnit?.salePrice ?? sellingUnit?.regularPrice ?? 0
  );

  const handleAddToCart = () => {
    if (!variant || !sellingUnit || !sellingUnit.id) {
      alert("এই প্রোডাক্টটি এখন Cart-এ যোগ করা যাচ্ছে না।");
      return;
    }

    addToCart({
      productId: String(product.id),
      variantId: String(variant.id),
      sellingUnitId: String(sellingUnit.id),
      name: product.name,
      variantName: variant.name || "Default",
      price,
      image: product.image || "",
      quantity: 1,
    });
  };

  const handleAddToWish = () => {
    if (!variant) {
      alert("এই প্রোডাক্টের Variant পাওয়া যায়নি।");
      return;
    }

    addToWish({
      productId: String(product.id),
      variantId: String(variant.id),
      sellingUnitId: sellingUnit?.id ? String(sellingUnit.id) : undefined,
      name: product.name,
      variantName: variant.name || "Default",
      price,
      image: product.image || "",
      stock: String(variant.stock ?? variant.stockQuantity ?? ""),
      category: product.category?.name || "",
    });
  };

  return (
    <div className="group overflow-hidden rounded-2xl border border-gray-100 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative h-52 overflow-hidden bg-gray-100 sm:h-60">
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-gray-400">
            No Image
          </div>
        )}

        <button
          onClick={handleAddToWish}
          aria-label="Add to wishlist"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-600 shadow transition hover:bg-emerald-600 hover:text-white"
        >
          <Heart size={17} />
        </button>

        <Link
          href={`/shop/${product.slug}`}
          className="absolute bottom-3 left-3 right-3 translate-y-3 rounded-lg bg-white py-2.5 text-center text-sm font-semibold text-gray-800 opacity-0 shadow transition group-hover:translate-y-0 group-hover:opacity-100"
        >
          Quick View
        </Link>
      </div>

      <div className="p-4">
        <p className="mb-1 text-xs font-medium text-emerald-600">
          {product.category?.name}
        </p>

        <h3 className="line-clamp-1 text-sm font-semibold text-gray-800">
          {product.name}
        </h3>

  

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-bold text-emerald-700">
              ৳{price.toLocaleString("en-BD")}
            </span>
          </div>

          <button
            onClick={handleAddToCart}
            aria-label="Add to cart"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition hover:bg-emerald-600 hover:text-white"
          >
            <ShoppingCart size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}