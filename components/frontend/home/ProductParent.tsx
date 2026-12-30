/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, ShoppingCart } from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

export type Category = {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
  image: string | null;
};

export type ProductImage = {
  id: string;
  imageUrl: string;
};

export type ProductVariant = {
  id: string;
  name?: string;
  stock?: string | number;
  stockQuantity?: string | number;
  price?: string | number;
  variantSellingUnitByVariantId?: Array<{
    id?: string;
    regularPrice: string | number;
    salePrice: string | number | null;
  }>;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  shortDescription: string | null;
  categoryId: string;
  category: Category;
  productType: string;
  attributes: unknown;
  thumbnail: string | null;
  price?: string | number;
  isFeatured: boolean;
  status: boolean;
  metaTitle: string | null;
  metaDescription: string | null;
  metaKeywords: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  createdBy: string | null;
  updatedBy: string | null;
  productImageByProductId: ProductImage[];
  productVariantByProductId: ProductVariant[];
  image?: string | null;
};

export default function ProductParent() {
  const [productlist, setProductlist] = useState<Product[]>([]);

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
              product.status === true &&
              product.isFeatured === true &&
              !product.deletedAt,
          )
          .slice(0, 4)
          .map((product: Product) => ({
            ...product,
            image:
              product.thumbnail ??
              product.productImageByProductId?.[0]?.imageUrl ??
              null,
          }));

        setProductlist(products);
      } catch {
        setProductlist([]);
      }
    };

    getProduct();
  }, []);

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {productlist.map((product) => {
        const sellingUnit =
          product.productVariantByProductId?.[0]
            ?.variantSellingUnitByVariantId?.[0];

        const price = Number(
          sellingUnit?.salePrice ?? sellingUnit?.regularPrice ?? 0,
        );

        const oldPrice = Number(sellingUnit?.regularPrice ?? 0);

        const discount =
          oldPrice > price
            ? Math.round(((oldPrice - price) / oldPrice) * 100)
            : 0;

        return (
          <div
            key={product.id}
            className="group overflow-hidden rounded-2xl border border-gray-100 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl"
          >
            <div className="relative h-52 overflow-hidden bg-gray-100 sm:h-60">
              {product.image && (
                <img
                  src={product.image}
                  alt={product.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                />
              )}

              {discount > 0 && (
                <span className="absolute left-3 top-3 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white">
                  -{discount}%
                </span>
              )}

              <button
                aria-label="Add to wishlist"
                className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-600 shadow transition hover:bg-emerald-600 hover:text-white"
              >
                <Heart size={17} />
              </button>

              <Link
                href={`/products/${product.slug}`}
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
                <div>
                  <span className="text-lg font-bold text-gray-900">
                    ৳{price.toLocaleString("en-IN")}
                  </span>

                  {discount > 0 && (
                    <span className="ml-2 text-xs text-gray-400 line-through">
                      ৳{oldPrice.toLocaleString("en-IN")}
                    </span>
                  )}
                </div>

                <button
                  aria-label="Add to cart"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition hover:bg-emerald-600 hover:text-white"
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
