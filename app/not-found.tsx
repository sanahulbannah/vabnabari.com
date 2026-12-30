import Image from "next/image";
import Link from "next/link";
import { Home, ShoppingBag } from "lucide-react";

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-light-bg px-4 py-10 text-center">
      {/* পেছনের ভাসমান গোল */}
      <div className="animate-float absolute -left-16 top-10 h-56 w-56 rounded-full bg-primary/15 blur-2xl" />
      <div className="animate-float absolute -right-10 bottom-10 h-72 w-72 rounded-full bg-primary/20 blur-3xl [animation-delay:2s]" />

      <div className="animate-fade-up relative flex flex-col items-center">
        <Image src="/logo.png" alt="ভাবনাবাড়ি" width={784} height={321} priority className="h-20 w-auto mix-blend-multiply" />

        {/* 404 */}
        <div className="mt-6 flex items-center gap-2 text-[7rem] font-bold leading-none text-secondary sm:text-[11rem]">
          <span>4</span>
          <span className="animate-float relative flex h-24 w-24 items-center justify-center rounded-full bg-primary text-white shadow-2xl shadow-primary/40 sm:h-36 sm:w-36">
            <span className="absolute inset-0 rounded-full bg-primary opacity-20 motion-safe:animate-ping" />
            <ShoppingBag className="relative h-12 w-12 motion-safe:animate-bounce sm:h-16 sm:w-16" />
          </span>
          <span>4</span>
        </div>

        <h1 className="mt-6 text-2xl font-bold text-secondary sm:text-3xl">
          ওহ! পেজটি <span className="text-primary">খুঁজে পাওয়া যায়নি</span>
        </h1>
        <p className="mt-3 max-w-md text-sm leading-7">
          আপনি যে পেজটি খুঁজছেন সেটি সরানো হয়েছে, অথবা ঠিকানাটি ভুল।
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="flex items-center gap-2 rounded-full bg-primary px-7 py-3 text-sm font-bold text-white shadow-lg shadow-primary/30 transition hover:-translate-y-1">
            <Home size={17} /> হোমে ফিরে যান
          </Link>
          <Link href="/shop" className="flex items-center gap-2 rounded-full border-2 border-primary bg-white px-7 py-3 text-sm font-bold text-primary transition hover:-translate-y-1">
            <ShoppingBag size={17} /> কেনাকাটা করুন
          </Link>
        </div>
      </div>
    </main>
  );
}