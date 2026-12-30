import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Product } from "../../../../types/products";
import ProductView from "@/components/frontend/product/ProductView";

type Props = {
  params: Promise<{ slug: string }>;
};

async function ProductContent({ params }: Props) {
  const slug = decodeURIComponent((await params).slug);

  const res = await fetch(`${process.env.API_URL}/products`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Product load করা যায়নি");

  const result = await res.json();
  const product: Product | undefined = (result.data ?? []).find(
    (p: Product) => p.slug === slug && p.status !== false,
  );
  if (!product) notFound();

  return <ProductView key={product.id} product={product} />;
}

export default function ProductDetails({ params }: Props) {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <Link href="/shop" className="text-sm text-primary">
        Back to shop
      </Link>
      <Suspense fallback={<p className="py-10">Product loading...</p>}>
        <ProductContent params={params} />
      </Suspense>
    </main>
  );
}