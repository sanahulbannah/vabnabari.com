import { Zap } from "lucide-react";
import ProductCard from "./Product";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

type Product = {
  id: string;
  name: string;
  slug: string;
  category: {
    id: string;
    name: string;
  };
  status: boolean;
  deletedAt: string | null;
  thumbnail: string | null;
  productImageByProductId: {
    id: string;
    imageUrl: string;
  }[];
  productVariantByProductId: {
    id: string;
    variantSellingUnitByVariantId: {
      regularPrice: number | string;
      salePrice: number | string | null;
    }[];
  }[];
  image?: string | null;
  price?: number;
  oldPrice?: number;
  discount?: string;
};

type FlashSaleContent = {
  title: string;
  subtitle: string;
};

async function getFlashSaleContent(): Promise<FlashSaleContent> {
  try {
    const res = await fetch(`${API_URL}/website-content`, {
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error("Flash sale content fetch failed");
    }

    const result = await res.json();

    const contents = Array.isArray(result) ? result : result.data || [];

    const flashSale = contents.find(
      (item: any) =>
        item.type === "flashSale" &&
        item.status === "published" &&
        item.enabled,
    );

    return {
      title: flashSale?.title || "Flash Sale",
      subtitle:
        flashSale?.subtitle ||
        "Grab your favorite products before the offer ends.",
    };
  } catch {
    return {
      title: "Flash Sale",
      subtitle: "Grab your favorite products before the offer ends.",
    };
  }
}

async function getFlashSaleProducts(): Promise<Product[]> {
  try {
    const res = await fetch(`${API_URL}/products`, {
      cache: "no-store",
    });

    if (!res.ok) {
      return [];
    }

    const result = await res.json();

    const products: Product[] = Array.isArray(result)
      ? result
      : result.data || [];

    return products
      .filter((product) => product.status === true && !product.deletedAt)
      .map((product) => {
        const sellingUnits =
          product.productVariantByProductId?.flatMap(
            (variant) => variant.variantSellingUnitByVariantId || [],
          ) || [];

        const discountedUnit = sellingUnits.find(
          (unit) =>
            unit.salePrice !== null &&
            Number(unit.salePrice) > 0 &&
            Number(unit.salePrice) < Number(unit.regularPrice),
        );

        if (!discountedUnit) {
          return null;
        }

        const oldPrice = Number(discountedUnit.regularPrice);
        const price = Number(discountedUnit.salePrice);

        const discount = Math.round(((oldPrice - price) / oldPrice) * 100);

        return {
          ...product,
          image:
            product.thumbnail ||
            product.productImageByProductId?.[0]?.imageUrl ||
            null,
          price,
          oldPrice,
          discount: `${discount}%`,
        } as Product;
      })
      .filter((product): product is Product => product !== null)
      .slice(0, 4);
  } catch {
    return [];
  }
}

export default async function FlashSale() {
  const [content, products] = await Promise.all([
    getFlashSaleContent(),
    getFlashSaleProducts(),
  ]);

  if (products.length === 0) {
    return null;
  }

  return (
    <section className="bg-[#123b36] py-12">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 text-orange-400">
              <Zap size={20} fill="currentColor" />

              <span className="text-sm font-bold uppercase tracking-widest">
                Limited Time Deal
              </span>
            </div>

            <h2 className="mt-2 text-3xl font-extrabold text-white">
              {content.title}
            </h2>

            <p className="mt-2 text-sm text-emerald-100">{content.subtitle}</p>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={
                product as unknown as Parameters<
                  typeof ProductCard
                >[0]["product"]
              }
            />
          ))}
        </div>
      </div>
    </section>
  );
}
