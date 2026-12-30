/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  LocateFixed,
  ShieldCheck,
  ShoppingBag,
  Wallet,
  User,
  Banknote,
  Gift,
  CheckCircle2,
} from "lucide-react";
import { useCartStore } from "@/stores/cart-store";
import { toast } from "react-toastify";
import { useRouter } from "next/navigation";

const divisions = [
  "ঢাকা",
  "চট্টগ্রাম",
  "রাজশাহী",
  "খুলনা",
  "বরিশাল",
  "সিলেট",
  "রংপুর",
  "ময়মনসিংহ",
];

type PaymentMethod =
  | "বিকাশ"
  | "নগদ"
  | "রকেট"
  | "ইসলামী ব্যাংক"
  | "ডাচ্-বাংলা ব্যাংক"
  | "ক্যাশ অন ডেলিভারি";

const card = "rounded-3xl border border-gray-100 bg-white p-5 shadow-sm md:p-7";

const heading = "mb-5 flex items-center gap-3 text-lg font-bold text-gray-900";

const iconBox =
  "flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff1ed] text-primary";

const label = "block text-sm font-medium text-gray-700";

const input =
  "mt-2 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10";

const choice =
  "cursor-pointer rounded-2xl border-2 border-gray-100 p-4 text-center transition hover:border-gray-300 has-[:checked]:border-primary has-[:checked]:bg-[#fff5f2] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-primary/20";

export default function CheckoutPage() {
  const carts = useCartStore((state) => state.carts);
  const clearCart = useCartStore((state) => state.clearCart);
  const router = useRouter();
  const [address, setAddress] = useState("");
  const [division, setDivision] = useState("");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");

  const [payment, setPayment] = useState<PaymentMethod>("ক্যাশ অন ডেলিভারি");

  const [referralCode, setReferralCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const code = params.get("ref") || params.get("referralCode");

    if (code) {
      setReferralCode(code.trim().toUpperCase());
    }
  }, []);

  let subtotal = 0;
  for (const item of carts) {
    subtotal += Number(item.price) * Number(item.quantity);
  }

  const deliveryCharge = 80;
  const delivery = subtotal >= 2000 ? 0 : deliveryCharge;
  const total = subtotal + delivery;

  function getLocation() {
    if (!navigator.geolocation) {
      toast.error("এই ব্রাউজারে লোকেশন সুবিধা নেই");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=bn`,
          );

          if (!res.ok) {
            throw new Error("লোকেশন পাওয়া যায়নি");
          }

          const data = await res.json();

          if (!data.display_name) {
            toast.error("ঠিকানা পাওয়া যায়নি");
            return;
          }

          setAddress(data.display_name);

          const a = data.address || {};

          const foundDivision = divisions.find((d) => a.state?.includes(d));

          const foundDistrict = a.state_district || a.county || a.city || "";

          const foundUpazila =
            a.subdistrict ||
            a.municipality ||
            a.city_district ||
            a.town ||
            a.suburb ||
            a.village ||
            "";

          setDivision(foundDivision || "");
          setDistrict(foundDistrict.replace(" জেলা", ""));
          setUpazila(foundUpazila.replace(" উপজেলা", ""));

          toast.success("আপনার লোকেশন পাওয়া গেছে");
        } catch {
          toast.error("ঠিকানা পাওয়া যায়নি");
        }
      },
      () => {
        toast.error("লোকেশন পাওয়া যায়নি। Permission চালু করুন।");
      },
    );
  }

  async function placeOrder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (submitting) return;

    if (carts.length === 0) {
      toast.error("আপনার কার্ট খালি");
      return;
    }

    const formData = new FormData(e.currentTarget);

    const customerName = String(formData.get("name") || "").trim();
    const customerPhone = String(formData.get("phone") || "").trim();
    const customerEmail = String(formData.get("email") || "").trim();
    const customerNote = String(formData.get("note") || "").trim();

    if (
      !customerName ||
      !customerPhone ||
      !division ||
      !district ||
      !upazila ||
      !address
    ) {
      toast.error("সকল প্রয়োজনীয় তথ্য পূরণ করুন");
      return;
    }

    const invalidItem = carts.find(
      (item) =>
        !item.productId ||
        !item.variantId ||
        !item.sellingUnitId ||
        Number(item.quantity) <= 0,
    );

    if (invalidItem) {
      toast.error("কার্টের কোনো পণ্যের তথ্য সঠিক নয়");
      return;
    }

    const orderData = {
      customerName,
      customerPhone,
      customerEmail: customerEmail || undefined,

      shippingAddress: {
        division,
        district,
        upazila,
        address,
      },

      paymentMethod: payment,
      customerNote: customerNote || undefined,

      referralCode: referralCode.trim()
        ? referralCode.trim().toUpperCase()
        : undefined,

      items: carts.map((item) => ({
        productId: item.productId,
        variantId: item.variantId,
        sellingUnitId: item.sellingUnitId,
        quantity: item.quantity,
      })),
    };

    try {
      setSubmitting(true);

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api"}/orders`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(orderData),
        },
      );

      const result = await res.json();

      if (!res.ok || result.success === false) {
        throw new Error(result.message || "অর্ডার তৈরি করা যায়নি");
      }

      const order = result.data;

      if (!order?.id) {
        throw new Error("অর্ডার তৈরি হয়েছে, কিন্তু Order ID পাওয়া যায়নি");
      }

      toast.success("আপনার অর্ডার সফলভাবে সম্পন্ন হয়েছে!");

      clearCart();

      const confirmUrl = order.accessToken
        ? `/order-confirm/${order.id}?token=${encodeURIComponent(order.accessToken)}`
        : `/order-confirm/${order.id}`;

      router.push(confirmUrl);
    } catch (error) {
      console.error("Order Error:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "অর্ডার তৈরি করতে সমস্যা হয়েছে",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#fafafa] py-8 md:py-12">
      <div className="mx-auto max-w-6xl px-4">
        <Link
          href="/cart"
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-primary"
        >
          <ArrowLeft size={16} />
          কার্টে ফিরে যান
        </Link>

        <h1 className="mt-3 text-3xl font-bold text-gray-900">
          অর্ডার সম্পন্ন করুন
        </h1>

        <p className="mb-8 mt-1 text-sm text-gray-500">
          তথ্য দিন, পেমেন্ট বেছে নিন, তারপর অর্ডার নিশ্চিত করুন।
        </p>

        <form
          onSubmit={placeOrder}
          className="grid items-start gap-6 lg:grid-cols-3"
        >
          <div className="space-y-6 lg:col-span-2">
            {/* Delivery Information */}
            <section className={card}>
              <h2 className={heading}>
                <span className={iconBox}>
                  <User size={20} />
                </span>
                ডেলিভারির তথ্য
              </h2>

              <div className="grid gap-4 md:grid-cols-2">
                <label className={label}>
                  আপনার নাম *
                  <input
                    name="name"
                    required
                    minLength={3}
                    placeholder="সম্পূর্ণ নাম"
                    className={input}
                  />
                </label>

                <label className={label}>
                  মোবাইল নম্বর *
                  <input
                    name="phone"
                    type="tel"
                    required
                    pattern="01[3-9][0-9]{8}"
                    title="১১ সংখ্যার মোবাইল নম্বর লিখুন"
                    placeholder="01XXXXXXXXX"
                    className={input}
                  />
                </label>

                <label className={label}>
                  ইমেইল (ঐচ্ছিক)
                  <input
                    name="email"
                    type="email"
                    placeholder="example@gmail.com"
                    className={input}
                  />
                </label>

                <label className={label}>
                  বিভাগ *
                  <select
                    name="division"
                    required
                    value={division}
                    onChange={(e) => setDivision(e.target.value)}
                    className={input}
                  >
                    <option value="">নির্বাচন করুন</option>

                    {divisions.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>

                <label className={label}>
                  জেলা *
                  <input
                    name="district"
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="জেলার নাম"
                    className={input}
                  />
                </label>

                <label className={label}>
                  থানা / উপজেলা *
                  <input
                    name="upazila"
                    required
                    value={upazila}
                    onChange={(e) => setUpazila(e.target.value)}
                    placeholder="থানা বা উপজেলার নাম"
                    className={input}
                  />
                </label>

                <div className="md:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="address" className={label}>
                      বিস্তারিত ঠিকানা *
                    </label>

                    <button
                      type="button"
                      onClick={getLocation}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#fff1ed] px-4 py-2 text-xs font-semibold text-primary hover:bg-[#ffe4dd]"
                    >
                      <LocateFixed size={14} />
                      বর্তমান লোকেশন
                    </button>
                  </div>

                  <textarea
                    id="address"
                    name="address"
                    required
                    rows={3}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="বাড়ি, রাস্তা, এলাকা"
                    className={input}
                  />
                </div>

                <label className={`${label} md:col-span-2`}>
                  অতিরিক্ত নির্দেশনা (ঐচ্ছিক)
                  <textarea
                    name="note"
                    rows={2}
                    placeholder="ডেলিভারি নিয়ে কিছু বলার থাকলে লিখুন"
                    className={input}
                  />
                </label>
              </div>
            </section>

            {/* Referral Code */}
            <section className={card}>
              <h2 className={heading}>
                <span className={iconBox}>
                  <Gift size={20} />
                </span>
                রেফারেল কোড
              </h2>

              <label className={label}>
                Referral Code (ঐচ্ছিক)
                <input
                  type="text"
                  name="referralCode"
                  value={referralCode}
                  onChange={(e) =>
                    setReferralCode(e.target.value.toUpperCase())
                  }
                  placeholder="যেমন: VB12345"
                  className={input}
                  autoComplete="off"
                />
              </label>

              {referralCode.trim() ? (
                <div className="mt-3 flex items-center gap-2 rounded-xl bg-green-50 p-3 text-sm text-green-700">
                  <CheckCircle2 size={17} />
                  Referral Code যুক্ত করা হয়েছে: {referralCode}
                </div>
              ) : (
                <p className="mt-3 text-xs leading-6 text-gray-500">
                  আপনার কাছে কোনো রেফারেল কোড থাকলে এখানে লিখুন। রেফারেল লিংক
                  থেকে এলে কোডটি অটোমেটিক বসবে।
                </p>
              )}
            </section>

            {/* Payment Method */}
            <section className={card}>
              <h2 className={heading}>
                <span className={iconBox}>
                  <Wallet size={20} />
                </span>
                পেমেন্ট পদ্ধতি
              </h2>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  {
                    name: "বিকাশ",
                    logo: "/payment/bkash.png",
                    type: "mobile",
                  },
                  {
                    name: "নগদ",
                    logo: "/payment/nagad.png",
                    type: "mobile",
                  },
                  {
                    name: "রকেট",
                    logo: "/payment/rocket.png",
                    type: "mobile",
                  },
                  {
                    name: "ইসলামী ব্যাংক",
                    logo: "/payment/islami-bank.jpg",
                    type: "bank",
                  },
                  {
                    name: "ডাচ্-বাংলা ব্যাংক",
                    logo: "/payment/dutch-bangla-bank.png",
                    type: "bank",
                  },
                  {
                    name: "ক্যাশ অন ডেলিভারি",
                    logo: "",
                    type: "cash",
                  },
                ].map((p) => (
                  <label
                    key={p.name}
                    className={`${choice} relative flex flex-col items-center gap-2 ${
                      payment === p.name
                        ? "border-primary bg-[#fff5f2] ring-1 ring-primary"
                        : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value={p.name}
                      className="peer sr-only"
                      checked={payment === p.name}
                      onChange={() => setPayment(p.name as PaymentMethod)}
                    />

                    <span className="absolute right-2 top-2 hidden h-5 w-5 items-center justify-center rounded-full bg-primary text-xs text-white peer-checked:flex">
                      ✓
                    </span>

                    <span className="flex h-16 w-full items-center justify-center rounded-xl bg-white p-2">
                      {p.logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.logo}
                          alt={p.name}
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <Banknote size={35} className="text-primary" />
                      )}
                    </span>

                    <span className="text-center text-sm font-semibold text-gray-800">
                      {p.name}
                    </span>

                    {p.type === "cash" && (
                      <span className="text-[10px] text-green-600">
                        পণ্য হাতে পেয়ে পেমেন্ট
                      </span>
                    )}
                  </label>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-gray-50 p-4">
                <div>
                  <p className="text-sm font-semibold text-gray-800">
                    {payment} দিয়ে পেমেন্ট
                  </p>

                  <p className="mt-1 text-xs leading-5 text-gray-500">
                    {payment === "ক্যাশ অন ডেলিভারি"
                      ? "পণ্য হাতে পাওয়ার পর ডেলিভারি প্রতিনিধিকে টাকা পরিশোধ করুন।"
                      : "পেমেন্ট গেটওয়ে এখনও সংযুক্ত করা হয়নি। অর্ডার নিশ্চিত করার পর পেমেন্টের নির্দেশনা দেওয়া হবে।"}
                  </p>
                </div>

                <span className="shrink-0 text-xl font-bold text-primary">
                  ৳{total.toLocaleString("bn-BD")}
                </span>
              </div>
            </section>
          </div>

          {/* Order Summary */}
          <aside className={`${card} lg:sticky lg:top-6`}>
            <h2 className={heading}>
              <span className={iconBox}>
                <ShoppingBag size={20} />
              </span>
              অর্ডারের সারাংশ
            </h2>

            <div className="divide-y divide-gray-100">
              {carts.length === 0 && (
                <p className="py-3 text-sm text-gray-500">আপনার কার্ট খালি।</p>
              )}

              {carts.map((item) => (
                <div
                  key={`${item.productId}-${item.variantId}-${item.sellingUnitId}`}
                  className="flex justify-between gap-3 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-gray-800">{item.name}</p>

                    <p className="text-xs text-gray-500">
                      {item.variantName} × {item.quantity}
                    </p>
                  </div>

                  <span className="font-semibold">
                    ৳
                    {(
                      Number(item.price) * Number(item.quantity)
                    ).toLocaleString("bn-BD")}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-3 space-y-3 rounded-2xl bg-gray-50 p-4 text-sm">
              <p className="flex justify-between">
                <span>পণ্যের মূল্য</span>
                <span>৳{subtotal.toLocaleString("bn-BD")}</span>
              </p>

              <p className="flex justify-between">
                <span>ডেলিভারি চার্জ</span>
                <span>
                  {delivery === 0
                    ? "ফ্রি"
                    : `৳${delivery.toLocaleString("bn-BD")}`}
                </span>
              </p>

              <p className="flex items-center justify-between border-t border-dashed border-gray-300 pt-3 font-bold">
                <span>সর্বমোট</span>

                <span className="text-2xl text-primary">
                  ৳{total.toLocaleString("bn-BD")}
                </span>
              </p>
            </div>

            <button
              type="submit"
              disabled={carts.length === 0 || submitting}
              className="mt-5 w-full rounded-2xl bg-primary py-4 font-semibold text-white shadow-lg shadow-primary/25 transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "অর্ডার তৈরি হচ্ছে..." : "অর্ডার নিশ্চিত করুন"}
            </button>

            <p className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-500">
              <ShieldCheck size={16} className="text-green-600" />
              ২০০০ টাকা বা বেশি হলে ডেলিভারি ফ্রি
            </p>
          </aside>
        </form>
      </div>
    </div>
  );
}
