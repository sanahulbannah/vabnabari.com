"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AOS from "aos";
import "aos/dist/aos.css";
import { LogOut, Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export default function LogoutPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    AOS.init({ duration: 700, once: true, offset: 0 });
  }, []);

  const handleLogout = async () => {
    setLoading(true);
    setError("");

    const { error } = await authClient.signOut();

    if (error) {
      setLoading(false);
      setError(error.message || "লগ আউট হয়নি, আবার চেষ্টা করুন");
      return;
    }

    router.push("/login");
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-light-bg px-4 py-10">
      <div className="animate-float absolute -left-24 -top-24 size-80 rounded-full bg-primary/20 blur-3xl" />
      <div className="animate-float absolute -bottom-24 -right-24 size-96 rounded-full bg-primary/15 blur-3xl [animation-delay:-3s]" />

      <div data-aos="zoom-in" className="relative w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-2xl shadow-primary/10 sm:p-10">
        <Image src="/logo.png" alt="ভাবনাবাড়ি" width={220} height={90} priority className="mx-auto h-auto w-44" />

        <div data-aos="zoom-in" data-aos-delay="200" className="mx-auto mt-6 flex size-20 items-center justify-center rounded-full bg-light-bg text-primary ring-8 ring-primary/5">
          <LogOut className="size-9" />
        </div>

        <h1 data-aos="fade-up" data-aos-delay="250" className="mt-5 text-2xl text-secondary">
          লগ আউট করবেন?
        </h1>
        <p data-aos="fade-up" data-aos-delay="300" className="mt-2 text-sm">
          আবার কেনাকাটা করতে পুনরায় লগ ইন করতে হবে
        </p>

        {error && <p role="alert" className="mt-4 text-sm text-primary">{error}</p>}

        <div data-aos="fade-up" data-aos-delay="350" className="mt-6 space-y-3">
          <button
            onClick={handleLogout}
            disabled={loading}
            className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl shadow-lg shadow-primary/30 transition hover:-translate-y-0.5 active:scale-95 disabled:opacity-60"
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}
            {loading ? "লগ আউট হচ্ছে..." : "হ্যাঁ, লগ আউট"}
          </button>

          <Link href="/" className="flex h-12 w-full items-center justify-center rounded-xl border border-gray-200 text-sm transition hover:border-primary hover:text-primary">
            না, থাক
          </Link>
        </div>
      </div>
    </main>
  );
}