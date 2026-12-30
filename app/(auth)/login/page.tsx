"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import "aos/dist/aos.css";
import {
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShoppingBag,
  Heart,
  Package,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setError("");

    const { error } = await authClient.signIn.email({
      email: String(data.identifier),
      password: String(data.password),
      rememberMe: data.remember === "on",
    });

    if (error) {
      toast.error(error.message)
      setError(error.message || "লগ ইন হয়নি");
      console.log(error.message)
      return;
    }

    router.push("/");
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-light-bg px-4 py-10">
      <div className="animate-float absolute -right-24 -top-24 size-80 rounded-full bg-primary/20 blur-3xl" />
      <div className="animate-float absolute -bottom-24 -left-24 size-96 rounded-full bg-primary/15 blur-3xl [animation-delay:-3s]" />

      <div
        data-aos="zoom-in"
        className="relative grid w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl shadow-primary/10 lg:grid-cols-2"
      >
        {/* ফর্ম */}
        <section className="p-6 sm:p-10">
          <div
            data-aos="fade-down"
            data-aos-delay="150"
            className="text-center"
          >
            <Image
              src="/vabnabari-logo.png"
              alt="ভাবনাবাড়ি"
              width={220}
              height={90}
              priority
              className="mx-auto h-auto w-48"
            />
            <h1 className="mt-4 text-2xl text-secondary">আবার স্বাগতম!</h1>
            <p className="mt-1 text-sm">আপনার অ্যাকাউন্টে লগ ইন করুন</p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div data-aos="fade-up" data-aos-delay="200">
              <label
                htmlFor="identifier"
                className="mb-1.5 block text-sm text-secondary"
              >
                ইমেইল
              </label>
              <div className="group relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-400 transition group-focus-within:scale-110 group-focus-within:text-primary" />
                <input
                  id="identifier"
                  name="identifier"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="form-input pl-11!"
                />
              </div>
            </div>

            <div data-aos="fade-up" data-aos-delay="280">
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm text-secondary"
              >
                পাসওয়ার্ড
              </label>
              <div className="group relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-400 transition group-focus-within:scale-110 group-focus-within:text-primary" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="আপনার পাসওয়ার্ড"
                  className="form-input pl-11! pr-11!"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="পাসওয়ার্ড দেখুন বা লুকান"
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer bg-transparent! text-gray-400! hover:text-primary!"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            <div
              data-aos="fade-up"
              data-aos-delay="340"
              className="flex items-center justify-between text-sm"
            >
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  name="remember"
                  className="size-4 accent-primary"
                />
                মনে রাখুন
              </label>
              <Link
                href="/forgot-password"
                className="text-primary hover:underline"
              >
                পাসওয়ার্ড ভুলে গেছেন?
              </Link>
            </div>

            <div data-aos="fade-up" data-aos-delay="400">
              <button
                type="submit"
                className="group flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl shadow-lg shadow-primary/30 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/40 active:scale-95"
              >
                লগ ইন করুন
                <ArrowRight className="size-4 transition group-hover:translate-x-1" />
              </button>
            </div>
          </form>

          <p
            data-aos="fade-up"
            data-aos-delay="460"
            className="mt-6 text-center text-sm"
          >
            অ্যাকাউন্ট নেই?{" "}
            <Link href="/signup" className="text-primary hover:underline">
              সাইন আপ করুন
            </Link>
          </p>
        </section>

        {/* ডান পাশ */}
        <aside className="relative hidden flex-col items-center justify-center overflow-hidden bg-gradient-to-bl from-primary via-[#b93a2b] to-secondary p-12 text-center text-white lg:flex">
          <div className="animate-float absolute -left-16 -top-16 size-56 rounded-full border-[28px] border-white/10" />
          <div className="animate-float absolute -bottom-20 -right-10 size-64 rounded-full bg-white/10 [animation-delay:-4s]" />

          {/* ভাসমান আইকন */}
          <div
            data-aos="zoom-in"
            data-aos-delay="300"
            className="relative size-48"
          >
            <div className="absolute inset-0 animate-ping rounded-full bg-white/10 [animation-duration:3s] motion-reduce:animate-none" />
            <div className="absolute inset-6 flex items-center justify-center rounded-full bg-white text-primary shadow-2xl">
              <ShoppingBag className="size-16" />
            </div>
            <span className="animate-float absolute -right-2 top-2 rounded-2xl bg-white/20 p-3 backdrop-blur">
              <Heart className="size-6" />
            </span>
            <span className="animate-float absolute -left-3 bottom-3 rounded-2xl bg-white/20 p-3 backdrop-blur [animation-delay:-3s]">
              <Package className="size-6" />
            </span>
          </div>

          <h2
            data-aos="fade-up"
            data-aos-delay="400"
            className="relative mt-10 text-3xl"
          >
            কেনাকাটা চলুক আনন্দে
          </h2>
          <p
            data-aos="fade-up"
            data-aos-delay="500"
            className="relative mt-3 text-white/80"
          >
            লগ ইন করে আপনার অর্ডার আর পছন্দের পণ্য দেখুন
          </p>
        </aside>
      </div>
    </main>
  );
}
