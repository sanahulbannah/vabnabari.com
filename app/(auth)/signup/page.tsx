"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import AOS from "aos";
import "aos/dist/aos.css";
import {
  User, Mail, Phone, Lock, Eye, EyeOff,
  ArrowRight, Truck, ShieldCheck, Gift,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { toast } from "react-toastify";
import { useRouter } from "next/navigation";

const perks = [
  { icon: Truck, title: "দ্রুত ডেলিভারি", text: "আপনার দরজায় পৌঁছে যাবে পণ্য" },
  { icon: ShieldCheck, title: "নিরাপদ কেনাকাটা", text: "আপনার তথ্য থাকবে সুরক্ষিত" },
  { icon: Gift, title: "বিশেষ অফার", text: "সদস্যদের জন্য আকর্ষণীয় ছাড়" },
];

const signUpSchema = z
  .object({
    name: z.string().trim().min(2, "কমপক্ষে ২ অক্ষরের নাম দিন"),
    email: z.string().trim().email("সঠিক ইমেইল ঠিকানা দিন"),
    phone: z
      .string()
      .trim()
      .regex(/^01[3-9][0-9]{8}$/, "সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন"),
    password: z.string().min(8, "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে"),
    confirmPassword: z.string().min(1, "পাসওয়ার্ড আবার লিখুন"),
    terms: z.boolean().refine((val) => val === true, {
      message: "শর্তাবলী ও প্রাইভেসি পলিসি মেনে নিতে হবে",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "পাসওয়ার্ড দুটি মিলছে না",
    path: ["confirmPassword"],
  });

type SignUpFormData = z.infer<typeof signUpSchema>;

type FieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "name"> & {
  label: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  delay?: string;
  error?: { message?: string };
  registration: ReturnType<typeof Object>;
  children?: React.ReactNode;
};

function Field({ label, icon: Icon, delay, error, registration, children, ...props }: FieldProps) {
  return (
    <div data-aos="fade-up" data-aos-delay={delay}>
      <label htmlFor={props.name} className="mb-1.5 block text-sm text-secondary">
        {label}
      </label>
      <div className="group relative">
        <Icon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-400 transition group-focus-within:scale-110 group-focus-within:text-primary" />
        <input
          id={props.name}
          aria-invalid={Boolean(error)}
          className={`form-input pl-11! pr-11! ${error ? "border-primary ring-1 ring-primary/30" : ""}`}
          {...registration}
          {...props}
        />
        {children}
      </div>
      {error && (
        <p role="alert" className="mt-1 text-xs text-primary">
          {error.message}
        </p>
      )}
    </div>
  );
}

export default function SignUpPage() {
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(signUpSchema),
    mode: "onTouched",
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
      terms: false,
    },
  });



  const onSubmit = async (data: SignUpFormData) => {
    const { confirmPassword, terms, ...payload } = data;
    void confirmPassword;
    void terms;
    const { error } = await authClient.signUp.email(payload);
    if (error) {
      toast.error(error.message);
      return;
    }
    router.push("/");
    router.refresh();
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-light-bg px-4 py-10">
      {/* ভাসমান ব্যাকগ্রাউন্ড */}
      <div className="animate-float absolute -left-24 -top-24 size-80 rounded-full bg-primary/20 blur-3xl" />
      <div className="animate-float absolute -bottom-24 -right-24 size-96 rounded-full bg-primary/15 blur-3xl [animation-delay:-3s]" />

      <div
        data-aos="zoom-in"
        className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl shadow-primary/10 lg:grid-cols-2"
      >
        {/* বাম পাশ */}
        <aside className="relative hidden flex-col justify-center overflow-hidden bg-gradient-to-br from-primary via-[#b93a2b] to-secondary p-12 text-white lg:flex">
          <div className="animate-float absolute -right-16 -top-16 size-56 rounded-full border-[28px] border-white/10" />
          <div className="animate-float absolute -bottom-20 -left-10 size-64 rounded-full bg-white/10 [animation-delay:-4s]" />

          <div className="relative">
            <h2 data-aos="fade-right" data-aos-delay="200" className="text-4xl leading-snug">
              আপনার কেনাকাটার <br /> আস্থাঘর
            </h2>
            <p data-aos="fade-right" data-aos-delay="300" className="mt-3 text-white/80">
              we think about you
            </p>

            <ul className="mt-10 space-y-4">
              {perks.map(({ icon: Icon, title, text }, i) => (
                <li key={title} data-aos="fade-right" data-aos-delay={400 + i * 120}>
                  <div className="flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur transition duration-300 hover:translate-x-2 hover:bg-white/20">
                    <span className="rounded-xl bg-white p-2.5 text-primary">
                      <Icon className="size-5" />
                    </span>
                    <div>
                      <p>{title}</p>
                      <p className="text-sm text-white/70">{text}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* ফর্ম */}
        <section className="p-6 sm:p-10">
          <div data-aos="fade-down" data-aos-delay="150" className="text-center">
            <Image
              src="/vabnabari-logo.png"
              alt="ভাবনাবাড়ি"
              width={220}
              height={90}
              priority
              className="mx-auto h-auto w-48"
            />
            <h1 className="mt-4 text-2xl text-secondary">নতুন অ্যাকাউন্ট খুলুন</h1>
            <p className="mt-1 text-sm">কয়েক সেকেন্ডেই শুরু করুন কেনাকাটা</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
            <Field
              label="পুরো নাম"
              name="name"
              icon={User}
              delay="200"
              placeholder="আপনার নাম"
              autoComplete="name"
              error={errors.name}
              registration={register("name")}
            />

            <Field
              label="ইমেইল"
              name="email"
              type="email"
              icon={Mail}
              delay="250"
              placeholder="you@example.com"
              autoComplete="email"
              error={errors.email}
              registration={register("email")}
            />

            <Field
              label="মোবাইল নম্বর"
              name="phone"
              type="tel"
              icon={Phone}
              delay="300"
              placeholder="01XXXXXXXXX"
              autoComplete="tel"
              error={errors.phone}
              registration={register("phone")}
            />

            <Field
              label="পাসওয়ার্ড"
              name="password"
              type={showPassword ? "text" : "password"}
              icon={Lock}
              delay="350"
              placeholder="কমপক্ষে ৮ অক্ষর"
              autoComplete="new-password"
              error={errors.password}
              registration={register("password")}
            >
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label="পাসওয়ার্ড দেখুন বা লুকান"
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer bg-transparent! text-gray-400! hover:text-primary!"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </Field>

            <Field
              label="পাসওয়ার্ড নিশ্চিত করুন"
              name="confirmPassword"
              type={showPassword ? "text" : "password"}
              icon={Lock}
              delay="400"
              placeholder="আবার লিখুন"
              autoComplete="new-password"
              error={errors.confirmPassword}
              registration={register("confirmPassword")}
            />

            <div data-aos="fade-up" data-aos-delay="450">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  {...register("terms")}
                />
                আমি শর্তাবলী ও প্রাইভেসি পলিসি মেনে নিচ্ছি
              </label>
              {errors.terms && (
                <p role="alert" className="mt-1 text-xs text-primary">
                  {errors.terms.message}
                </p>
              )}
            </div>

            <div data-aos="fade-up" data-aos-delay="500">
              <button
                type="submit"
                disabled={isSubmitting}
                className="group flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl shadow-lg shadow-primary/30 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-primary/40 active:scale-95 disabled:opacity-60"
              >
                {isSubmitting ? "অ্যাকাউন্ট তৈরি হচ্ছে..." : "অ্যাকাউন্ট তৈরি করুন"}
                <ArrowRight className="size-4 transition group-hover:translate-x-1" />
              </button>
            </div>
          </form>

          <p data-aos="fade-up" data-aos-delay="550" className="mt-6 text-center text-sm">
            আগে থেকেই অ্যাকাউন্ট আছে?{" "}
            <Link href="/login" className="text-primary hover:underline">
              লগ ইন করুন
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}