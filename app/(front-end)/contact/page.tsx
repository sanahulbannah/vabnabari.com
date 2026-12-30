"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Send,
  MessageCircle,
  Headphones,
  ChevronDown,
  CheckCircle2,
  ArrowRight,
  MessageSquare,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

const faqs = [
  {
    question: "কীভাবে অর্ডার করব?",
    answer:
      "আমাদের পণ্যগুলো দেখুন, পছন্দের পণ্য নির্বাচন করুন, কার্টে যোগ করুন এবং আপনার ডেলিভারির তথ্য দিয়ে অর্ডার সম্পন্ন করুন।",
  },
  {
    question: "কীভাবে অর্ডার ট্র্যাক করব?",
    answer:
      "আপনার অ্যাকাউন্টে লগইন করে অর্ডার হিস্ট্রি থেকে অর্ডারের বর্তমান অবস্থা ও ট্র্যাকিং তথ্য দেখতে পারবেন।",
  },
  {
    question: "কী কী পেমেন্ট পদ্ধতি রয়েছে?",
    answer:
      "আমরা ক্যাশ অন ডেলিভারি এবং চেকআউটে উপলব্ধ অন্যান্য অনলাইন পেমেন্ট পদ্ধতি সমর্থন করি।",
  },
  {
    question: "পণ্য ফেরত বা পরিবর্তন করব কীভাবে?",
    answer:
      "আপনার অর্ডারের তথ্যসহ আমাদের কাস্টমার সাপোর্টে যোগাযোগ করুন। আমাদের টিম আপনাকে পণ্য ফেরত বা পরিবর্তনের নিয়ম জানিয়ে দেবে।",
  },
  {
    question: "পণ্য ডেলিভারি হতে কতদিন লাগে?",
    answer:
      "আপনার অবস্থান ও পণ্যের প্রাপ্যতার ওপর ডেলিভারির সময় নির্ভর করে। অর্ডারের আপডেট জানতে আমাদের সাপোর্ট টিমের সঙ্গে যোগাযোগ করুন।",
  },
];

type StoreSettings = {
  storeName: string;
  storeEmail: string;
  phone: string;
  address: string;
  description: string;
};

const initialSettings: StoreSettings = {
  storeName: "Vabna Bari",
  storeEmail: "support@vabnabari.com",
  phone: "+880 1700-000000",
  address: "ঢাকা, বাংলাদেশ",
  description: "আপনার বিশ্বস্ত অনলাইন শপিং গন্তব্য।",
};

export default function ContactPage() {
  const [store, setStore] = useState(initialSettings);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "সাধারণ জিজ্ঞাসা",
    message: "",
  });

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    const getSettings = async () => {
      try {
        const res = await fetch(`${API_URL}/setting`, {
          cache: "no-store",
        });

        if (!res.ok) return;

        const data = await res.json();
        const setting = data.setting || data.data || data;

        setStore({
          storeName: setting.storeName || initialSettings.storeName,
          storeEmail: setting.storeEmail || initialSettings.storeEmail,
          phone: setting.phone || initialSettings.phone,
          address: setting.address || initialSettings.address,
          description: setting.description || initialSettings.description,
        });
      } catch (error) {
        console.error("Contact page settings error:", error);
      }
    };

    getSettings();
  }, []);

  const phoneLink = `tel:${store.phone.replace(/[^\d+]/g, "")}`;
  const emailLink = `mailto:${store.storeEmail}`;
  const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    store.address,
  )}`;
  const mapEmbedLink = `https://www.google.com/maps?q=${encodeURIComponent(
    store.address,
  )}&output=embed`;

  const contactInfo = [
    {
      icon: Phone,
      title: "ফোনে যোগাযোগ",
      value: store.phone,
      description: "শনিবার - বৃহস্পতিবার, সকাল ৯টা - রাত ৮টা",
      link: phoneLink,
    },
    {
      icon: Mail,
      title: "ইমেইল করুন",
      value: store.storeEmail,
      description: "সাধারণত ২৪ ঘণ্টার মধ্যে উত্তর দেওয়া হয়।",
      link: emailLink,
    },
    {
      icon: MapPin,
      title: "আমাদের ঠিকানা",
      value: store.address,
      description: "আমাদের অফিসে সরাসরি যোগাযোগ করতে পারেন।",
      link: mapLink,
    },
    {
      icon: Clock,
      title: "কার্যক্রমের সময়",
      value: "সকাল ৯টা - রাত ৮টা",
      description: "শনিবার - বৃহস্পতিবার",
      link: null,
    },
  ];

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setSubmitted(false);
    setSubmitError("");

    try {
      const res = await fetch(`${API_URL}/contact`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = await res.json().catch(() => ({}));

      if (!res.ok || result.success === false) {
        throw new Error(
          result.message || "বার্তা পাঠানো যায়নি। আবার চেষ্টা করুন।",
        );
      }

      setSubmitted(true);
      setForm({
        name: "",
        email: "",
        phone: "",
        subject: "সাধারণ জিজ্ঞাসা",
        message: "",
      });
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "বার্তা পাঠানো যায়নি। আবার চেষ্টা করুন।",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#FAFAFA]">
      {/* হিরো সেকশন */}
      <section className="relative overflow-hidden border-b border-gray-100 bg-white">
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-light-bg px-4 py-2 text-xs font-semibold text-primary">
              <MessageCircle size={15} />
              আমরা আপনাকে সাহায্য করতে প্রস্তুত
            </span>

            <h1 className="mt-5 text-3xl font-bold leading-tight text-secondary sm:text-4xl lg:text-5xl">
              চলুন, কথা বলা
              <span className="text-primary"> শুরু করি।</span>
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-7 text-text sm:text-base">
              আপনার কোনো প্রশ্ন, পরামর্শ বা সাহায্যের প্রয়োজন আছে? আমরা আপনার
              কথা শুনতে আগ্রহী। {store.storeName}-এর আন্তরিক টিম সবসময় আপনাকে
              সাহায্য করতে প্রস্তুত।
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <a
                href="#contact-form"
                className="inline-flex items-center gap-2 rounded-xl !bg-primary px-6 py-3 text-sm font-semibold !text-white transition hover:!bg-[#b93e30]"
              >
                বার্তা পাঠান
                <ArrowRight size={17} />
              </a>

              <a
                href={phoneLink}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 !bg-white px-6 py-3 text-sm font-semibold !text-secondary transition hover:border-primary hover:!text-primary"
              >
                <Phone size={17} />
                ফোন করুন
              </a>
            </div>
          </div>

          <div className="pointer-events-none absolute -right-16 top-0 hidden h-full w-[48%] items-center justify-center md:flex">
            <div className="relative flex h-72 w-72 items-center justify-center rounded-full bg-light-bg lg:h-96 lg:w-96">
              <div className="absolute inset-8 rounded-full border border-primary/10" />

              <div className="flex h-40 w-40 items-center justify-center rounded-3xl bg-white text-primary shadow-xl lg:h-52 lg:w-52">
                <Headphones size={90} strokeWidth={1.2} />
              </div>

              <div className="absolute -right-2 top-10 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-white shadow-lg">
                <MessageCircle size={25} />
              </div>

              <div className="absolute -bottom-2 left-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-primary shadow-lg">
                <Mail size={25} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* যোগাযোগের তথ্য */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <span className="text-xs font-semibold tracking-widest text-primary">
            যোগাযোগের মাধ্যম
          </span>

          <h2 className="mt-2 text-2xl font-bold text-secondary sm:text-3xl">
            আপনার কথা শুনতে আমরা আগ্রহী
          </h2>

          <p className="mt-2 text-sm text-text">
            আমাদের সঙ্গে যোগাযোগের সবচেয়ে সহজ মাধ্যমটি বেছে নিন।
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {contactInfo.map((item) => {
            const Icon = item.icon;

            const content = (
              <>
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-light-bg text-primary transition group-hover:bg-primary group-hover:text-white">
                  <Icon size={22} />
                </span>

                <h3 className="mt-4 text-base font-bold text-secondary">
                  {item.title}
                </h3>

                <p className="mt-2 break-words text-sm font-semibold text-primary">
                  {item.value}
                </p>

                <p className="mt-2 text-xs leading-5 text-text">
                  {item.description}
                </p>
              </>
            );

            return (
              <div
                key={item.title}
                className="group rounded-2xl border border-gray-100 bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/20 hover:shadow-md"
              >
                {item.link ? (
                  <a href={item.link} className="block">
                    {content}
                  </a>
                ) : (
                  content
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* যোগাযোগ ফর্ম */}
      <section
        id="contact-form"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <div className="grid gap-7 lg:grid-cols-[1.4fr_0.8fr]">
          <div className="rounded-3xl border border-gray-100 bg-white p-5 sm:p-8 lg:p-10">
            <div className="mb-7">
              <span className="text-xs font-semibold tracking-widest text-primary">
                যোগাযোগ ফর্ম
              </span>

              <h2 className="mt-2 text-2xl font-bold text-secondary">
                আমাদের বার্তা পাঠান
              </h2>

              <p className="mt-2 text-sm text-text">
                নিচের ফর্মটি পূরণ করুন। আমরা যত দ্রুত সম্ভব আপনার সঙ্গে যোগাযোগ
                করব।
              </p>
            </div>

            {submitted && (
              <div className="mb-6 flex items-start gap-3 rounded-xl border border-green-100 bg-green-50 p-4 text-sm text-green-700">
                <CheckCircle2 size={20} className="shrink-0" />
                আপনার বার্তা সফলভাবে পাঠানো হয়েছে।
              </div>
            )}

            {submitError && (
              <div className="mb-6 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-secondary">
                    আপনার পূর্ণ নাম *
                  </label>

                  <input
                    required
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="আপনার নাম লিখুন"
                    className="form-input"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-secondary">
                    ইমেইল ঠিকানা *
                  </label>

                  <input
                    required
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="আপনার ইমেইল লিখুন"
                    className="form-input"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-secondary">
                    ফোন নম্বর
                  </label>

                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="০১XXXXXXXXX"
                    className="form-input"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-secondary">
                    যোগাযোগের বিষয় *
                  </label>

                  <select
                    required
                    name="subject"
                    value={form.subject}
                    onChange={handleChange}
                    className="form-input"
                  >
                    <option>সাধারণ জিজ্ঞাসা</option>
                    <option>অর্ডার সংক্রান্ত</option>
                    <option>পেমেন্ট সমস্যা</option>
                    <option>পণ্য ফেরত ও টাকা ফেরত</option>
                    <option>পণ্য সম্পর্কে তথ্য</option>
                    <option>অন্যান্য</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-secondary">
                  আপনার বার্তা *
                </label>

                <textarea
                  required
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  placeholder="আপনার বার্তা এখানে লিখুন..."
                  rows={6}
                  className="form-input !h-auto !resize-none !py-3"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl !bg-primary px-6 py-3.5 text-sm font-semibold !text-white transition hover:!bg-[#b93e30] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {submitting ? "পাঠানো হচ্ছে..." : "বার্তা পাঠিয়ে দিন"}
                <Send size={17} />
              </button>
            </form>
          </div>

          {/* পাশের তথ্য */}
          <div className="flex flex-col gap-5">
            <div className="relative overflow-hidden rounded-3xl bg-primary p-7 text-white sm:p-9">
              <div className="relative z-10">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
                  <Headphones size={25} />
                </span>

                <h2 className="mt-6 text-2xl font-bold">
                  দ্রুত সাহায্য প্রয়োজন?
                </h2>

                <p className="mt-3 text-sm leading-7 text-white/80">
                  {store.storeName}-এর কাস্টমার সাপোর্ট টিম অর্ডার, পণ্য কিংবা
                  অন্য যেকোনো বিষয়ে আপনাকে সাহায্য করতে প্রস্তুত।
                </p>

                <a
                  href={phoneLink}
                  className="mt-7 inline-flex items-center gap-2 rounded-xl !bg-white px-5 py-3 text-sm font-semibold !text-primary transition hover:!bg-light-bg"
                >
                  <Phone size={17} />
                  সাপোর্টে ফোন করুন
                </a>
              </div>

              <div className="pointer-events-none absolute -bottom-20 -right-12 h-56 w-56 rounded-full border-[35px] border-white/10" />
            </div>

            <div className="rounded-3xl border border-gray-100 bg-white p-7 sm:p-9">
              <h3 className="text-lg font-bold text-secondary">
                আমাদের সঙ্গে যুক্ত থাকুন
              </h3>

              <p className="mt-2 text-sm leading-6 text-text">
                নতুন পণ্য, আপডেট এবং বিশেষ অফারের খবর পেতে
                {` ${store.storeName}`} এর সঙ্গে যুক্ত থাকুন।
              </p>

              <a
                href={emailLink}
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary"
              >
                <Mail size={16} />
                {store.storeEmail}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ঠিকানা ও ম্যাপ */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid overflow-hidden rounded-3xl border border-gray-100 bg-white lg:grid-cols-2">
          <div className="p-7 sm:p-10">
            <span className="text-xs font-semibold tracking-widest text-primary">
              আমাদের খুঁজে নিন
            </span>

            <h2 className="mt-3 text-2xl font-bold text-secondary">
              আমাদের ঠিকানা
            </h2>

            <p className="mt-3 text-sm leading-7 text-text">
              আমরা আপনাকে স্বাগত জানাতে আগ্রহী। আমাদের ঠিকানায় আসতে পারেন অথবা
              গুগল ম্যাপের মাধ্যমে যাতায়াতের পথ দেখে নিতে পারেন।
            </p>

            <div className="mt-7 flex items-start gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-light-bg text-primary">
                <MapPin size={21} />
              </span>

              <div>
                <h3 className="font-semibold text-secondary">অফিসের ঠিকানা</h3>

                <p className="mt-1 text-sm text-text">{store.address}</p>
              </div>
            </div>

            <a
              href={mapLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-7 inline-flex items-center gap-2 rounded-xl !bg-primary px-5 py-3 text-sm font-semibold !text-white transition hover:!bg-[#b93e30]"
            >
              যাতায়াতের পথ দেখুন
              <ArrowRight size={17} />
            </a>
          </div>

          <div className="min-h-[280px] bg-light-bg">
            <iframe
              title={`${store.storeName} এর অবস্থান`}
              src={mapEmbedLink}
              width="100%"
              height="100%"
              className="min-h-[280px] border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>

      {/* সাধারণ জিজ্ঞাসা */}
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <span className="text-xs font-semibold tracking-widest text-primary">
            সাধারণ জিজ্ঞাসা
          </span>

          <h2 className="mt-2 text-2xl font-bold text-secondary sm:text-3xl">
            সচরাচর জিজ্ঞাসিত প্রশ্ন
          </h2>

          <p className="mt-2 text-sm text-text">
            আপনাদের সাধারণ প্রশ্নগুলোর উত্তর এখানে দেওয়া হয়েছে।
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, index) => (
            <div
              key={faq.question}
              className="overflow-hidden rounded-2xl border border-gray-100 bg-white"
            >
              <button
                onClick={() => setOpenFaq(openFaq === index ? null : index)}
                className="flex w-full items-center justify-between gap-4 !bg-white px-5 py-5 text-left !text-secondary transition hover:!text-primary"
              >
                <span className="text-sm font-semibold sm:text-base">
                  {faq.question}
                </span>

                <ChevronDown
                  size={19}
                  className={`shrink-0 text-primary transition-transform duration-300 ${
                    openFaq === index ? "rotate-180" : ""
                  }`}
                />
              </button>

              {openFaq === index && (
                <div className="animate-fade-up border-t border-gray-100 px-5 py-4">
                  <p className="text-sm leading-7 text-text">{faq.answer}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* নিচের অংশ */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-light-bg px-6 py-10 text-center sm:py-12">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-primary shadow-sm">
            <MessageSquare size={24} />
          </span>

          <h2 className="mt-5 text-2xl font-bold text-secondary">
            আপনাকে সাহায্য করতে আমরা সবসময় প্রস্তুত!
          </h2>

          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-text">
            {store.description}
          </p>

          <Link
            href="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-xl !bg-primary px-6 py-3 text-sm font-semibold !text-white transition hover:!bg-[#b93e30]"
          >
            কেনাকাটা চালিয়ে যান
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>
    </main>
  );
}
