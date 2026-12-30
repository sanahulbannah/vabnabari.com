/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import SectionHeading from "./SectionHeading";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

type Category = {
  id: string;
  name: string;
  slug: string;
  parentId?: string | null;
  image?: string | null;
};

type WebsiteContent = {
  title: string;
  subtitle: string;
};

async function getCategoryContent(): Promise<WebsiteContent> {
  try {
    const res = await fetch(`${API_URL}/website-content`, {
      cache: "no-store",
    });

    if (!res.ok) {
      return {
        title: "জনপ্রিয় ক্যাটাগরি",
        subtitle: "আপনার পছন্দের ক্যাটাগরি থেকে পণ্য খুঁজে নিন।",
      };
    }

    const result = await res.json();
    const contents = Array.isArray(result) ? result : (result.data ?? []);

    const content = contents.find(
      (item: any) =>
        item.type === "category" && item.status === "published" && item.enabled,
    );

    return {
      title: content?.title || "জনপ্রিয় ক্যাটাগরি",
      subtitle:
        content?.subtitle || "আপনার পছন্দের ক্যাটাগরি থেকে পণ্য খুঁজে নিন।",
    };
  } catch {
    return {
      title: "জনপ্রিয় ক্যাটাগরি",
      subtitle: "আপনার পছন্দের ক্যাটাগরি থেকে পণ্য খুঁজে নিন।",
    };
  }
}

async function getCategories(): Promise<Category[]> {
  try {
    const res = await fetch(`${API_URL}/categories`, {
      cache: "no-store",
    });

    if (!res.ok) return [];

    const result = await res.json();

    return (result.data ?? []).filter((item: Category) => !item.parentId);
  } catch {
    return [];
  }
}

export default async function Categories() {
  const [content, categories] = await Promise.all([
    getCategoryContent(),
    getCategories(),
  ]);

  if (categories.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-16">
      <SectionHeading title={content.title} subtitle={content.subtitle} />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {categories.map((category) => (
          <Link
            href={`/categories/${category.slug}`}
            key={category.id}
            className="group rounded-2xl border border-gray-100 bg-white p-5 text-center transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg"
          >
            <div className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-emerald-50 text-4xl transition group-hover:scale-110">
              {category.image ? (
                <img
                  src={category.image}
                  alt={category.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                "🛍️"
              )}
            </div>

            <h3 className="mt-4 text-sm font-bold text-gray-800">
              {category.name}
            </h3>
          </Link>
        ))}
      </div>
    </section>
  );
}
