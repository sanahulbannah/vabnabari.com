"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AOS from "aos";
import "aos/dist/aos.css";
import { LockKeyhole, ArrowLeft } from "lucide-react";
import { authClient } from "@/lib/auth-client";

function ResetForm() {
  const router = useRouter();
  const token = useSearchParams().get("token");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (data.password !== data.confirm) return setError("পাসওয়ার্ড দুটি মিলছে না");

    setLoading(true);
    setError("");
    const { error } = await authClient.resetPassword({
      newPassword: String(data.password || ""),
      token: token ?? undefined,
    });
    setLoading(false);

    if (error) return setError(error.message || "পাসওয়ার্ড বদলানো যায়নি");
    router.push("/login?reset=success");
  };

  if (!token) {
    return <p className="text-center text-sm text-primary">লিংকটি সঠিক নয় বা মেয়াদ শেষ। আবার reset link চেয়ে নিন।</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <input name="password" type="password" required minLength={8} placeholder="নতুন পাসওয়ার্ড" aria-label="নতুন পাসওয়ার্ড" className="form-input" />
      <input name="confirm" type="password" required minLength={8} placeholder="আবার লিখুন" aria-label="পাসওয়ার্ড নিশ্চিত করুন" className="form-input" />
      {error && <p role="alert" className="text-sm text-primary">{error}</p>}
      <button disabled={loading} className="h-12 w-full cursor-pointer rounded-xl shadow-lg shadow-primary/30 transition hover:-translate-y-0.5 active:scale-95 disabled:opacity-60">
        {loading ? "অপেক্ষা করুন..." : "পাসওয়ার্ড বদলান"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  useEffect(() => {
    AOS.init({ duration: 700, once: true, offset: 0 });
  }, []);

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-light-bg px-4 py-10">
      <div className="animate-float absolute -right-24 -top-24 size-80 rounded-full bg-primary/20 blur-3xl" />
      <div className="animate-float absolute -bottom-24 -left-24 size-96 rounded-full bg-primary/15 blur-3xl [animation-delay:-3s]" />

      <div data-aos="zoom-in" className="relative w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-2xl shadow-primary/10 sm:p-10">
        <Image src="/logo.png" alt="ভাবনাবাড়ি" width={220} height={90} priority className="mx-auto h-auto w-44" />

        <div data-aos="zoom-in" data-aos-delay="200" className="mx-auto mt-6 flex size-20 items-center justify-center rounded-full bg-light-bg text-primary ring-8 ring-primary/5">
          <LockKeyhole className="size-9" />
        </div>

        <h1 data-aos="fade-up" data-aos-delay="250" className="mt-5 text-2xl text-secondary">নতুন পাসওয়ার্ড দিন</h1>
        <p data-aos="fade-up" data-aos-delay="300" className="mt-2 text-sm">কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন</p>

        <div data-aos="fade-up" data-aos-delay="350" className="mt-6 text-left">
          <Suspense>
            <ResetForm />
          </Suspense>
        </div>

        <Link href="/login" className="mt-6 inline-flex items-center gap-1 text-sm text-primary hover:underline">
          <ArrowLeft className="size-4" /> লগ ইন পেজে ফিরে যান
        </Link>
      </div>
    </main>
  );
}