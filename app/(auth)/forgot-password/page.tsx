"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import AOS from "aos";
import "aos/dist/aos.css";
import { KeyRound, MailCheck, Mail, ArrowLeft } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    AOS.init({ duration: 700, once: true, offset: 0 });
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") || "").trim();
    setLoading(true);
    setError("");

    const { error } = await authClient.requestPasswordReset({
      email,
      redirectTo: `${window.location.origin}/reset-password`,
    });

    setLoading(false);
    if (error) return setError(error.message || "আবার চেষ্টা করুন");
    setSent(true);
  };

  const Icon = sent ? MailCheck : KeyRound;

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-light-bg px-4 py-10">
      <div className="animate-float absolute -left-24 -top-24 size-80 rounded-full bg-primary/20 blur-3xl" />
      <div className="animate-float absolute -bottom-24 -right-24 size-96 rounded-full bg-primary/15 blur-3xl [animation-delay:-3s]" />

      <div data-aos="zoom-in" className="relative w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-2xl shadow-primary/10 sm:p-10">
        <Image src="/logo.png" alt="ভাবনাবাড়ি" width={220} height={90} priority className="mx-auto h-auto w-44" />

        <div data-aos="zoom-in" data-aos-delay="200" className="mx-auto mt-6 flex size-20 items-center justify-center rounded-full bg-light-bg text-primary ring-8 ring-primary/5">
          <Icon className="size-9" />
        </div>

        <h1 data-aos="fade-up" data-aos-delay="250" className="mt-5 text-2xl text-secondary">
          {sent ? "ইমেইল চেক করুন" : "পাসওয়ার্ড ভুলে গেছেন?"}
        </h1>
        <p data-aos="fade-up" data-aos-delay="300" className="mt-2 text-sm">
          {sent ? "এই ইমেইলে অ্যাকাউন্ট থাকলে reset link পৌঁছে যাবে" : "আপনার ইমেইল দিন, আমরা reset link পাঠাব"}
        </p>

        {!sent && (
          <form data-aos="fade-up" data-aos-delay="350" onSubmit={handleSubmit} className="mt-6 space-y-4 text-left">
            <div className="group relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-400 group-focus-within:text-primary" />
              <input name="email" type="email" required placeholder="you@example.com" aria-label="ইমেইল" className="form-input pl-11!" />
            </div>
            {error && <p role="alert" className="text-sm text-primary">{error}</p>}
            <button disabled={loading} className="h-12 w-full cursor-pointer rounded-xl shadow-lg shadow-primary/30 transition hover:-translate-y-0.5 active:scale-95 disabled:opacity-60">
              {loading ? "পাঠানো হচ্ছে..." : "Reset link পাঠান"}
            </button>
          </form>
        )}

        <Link href="/login" className="mt-6 inline-flex items-center gap-1 text-sm text-primary hover:underline">
          <ArrowLeft className="size-4" /> লগ ইন পেজে ফিরে যান
        </Link>
      </div>
    </main>
  );
}