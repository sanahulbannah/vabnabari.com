import ProductCard from "./Product";
import { Product } from "./ProductParent";
import SectionHeading from "./SectionHeading";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

type NewArrivalsContent = {
  title: string;
  subtitle: string;
};

async function getNewArrivalsContent(): Promise<NewArrivalsContent> {
  try {
    const res = await fetch(`${API_URL}/website-content`, {
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error("Content fetch failed");
    }

    const result = await res.json();

    const contents = Array.isArray(result) ? result : result.data || [];

    const content = contents.find(
      (item: any) =>
        item.type === "newArrivals" &&
        item.status === "published" &&
        item.enabled,
    );

    return {
      title: content?.title || "New Arrivals",
      subtitle:
        content?.subtitle || "Check out the latest additions to our store.",
    };
  } catch {
    return {
      title: "New Arrivals",
      subtitle: "Check out the latest additions to our store.",
    };
  }
}

async function getNewArrivalProducts(): Promise<Product[]> {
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
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      .slice(0, 4)
      .map((product) => ({
        ...product,
        image:
          product.thumbnail ||
          product.productImageByProductId?.[0]?.imageUrl ||
          null,
      }));
  } catch {
    return [];
  }
}

export async function NewArrivals() {
  const [content, products] = await Promise.all([
    getNewArrivalsContent(),
    getNewArrivalProducts(),
  ]);

  if (products.length === 0) {
    return null;
  }

  return (
    <section className="bg-gray-50 py-16">
      <div className="mx-auto max-w-7xl px-4">
        <SectionHeading title={content.title} subtitle={content.subtitle} />

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
