import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function SectionHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="mb-7 flex items-end justify-between gap-4">
      <div>
        <p className="mb-1 text-sm font-semibold uppercase tracking-widest text-emerald-600">
          Explore Collection
        </p>
        <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">
          {title}
        </h2>
        <p className="mt-2 text-sm text-gray-500">{subtitle}</p>
      </div>

      <Link
        href="/shop"
        className="hidden items-center gap-2 text-sm font-semibold text-emerald-700 transition hover:gap-3 sm:flex"
      >
        View All <ArrowRight size={17} />
      </Link>
    </div>
  );
}