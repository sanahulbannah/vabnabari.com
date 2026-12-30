"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, Mail, MapPin, Phone, Loader2 } from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

const columns = [
  {
    title: "Quick Links",
    links: [
      { label: "Home", href: "/" },
      { label: "Shop", href: "/shop" },
      { label: "Categories", href: "/#categories" },
      { label: "Offers", href: "/#offers" },
      { label: "Contact Us", href: "/contact" },
    ],
  },
  {
    title: "Customer Service",
    links: [{ label: "Wishlist", href: "/wishlist" }],
  },
];

type StoreSettings = {
  storeName: string;
  logoUrl: string;
  description: string;
  storeEmail: string;
  phone: string;
  address: string;
};

export default function Footer() {
  const router = useRouter();

  const [accountLoading, setAccountLoading] = useState(false);

  const [store, setStore] = useState<StoreSettings>({
    storeName: "Vabna Bari",
    logoUrl: "/logo.png",
    description: "Your one-stop destination for quality products.",
    storeEmail: "support@vabnabari.com",
    phone: "+880 1234-567890",
    address: "Dhaka, Bangladesh",
  });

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
          storeName: setting.storeName || "Vabna Bari",
          logoUrl: setting.logoUrl || "/logo.png",
          description:
            setting.description ||
            "Your one-stop destination for quality products.",
          storeEmail: setting.storeEmail || "support@vabnabari.com",
          phone: setting.phone || "+880 1234-567890",
          address: setting.address || "Dhaka, Bangladesh",
        });
      } catch (error) {
        console.error("Footer settings error:", error);
      }
    };

    getSettings();
  }, []);

  const handleAccount = async () => {
    if (accountLoading) return;

    setAccountLoading(true);

    try {
      const res = await fetch(`${API_URL}/me`, {
        method: "GET",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store",
      });

      const responseText = await res.text();

      if (res.status === 401) {
        router.push("/login");
        return;
      }

      if (!res.ok) {
        throw new Error(`API Error: ${res.status} - ${responseText}`);
      }

      if (!responseText) {
        throw new Error("Account API returned empty response");
      }

      const result = JSON.parse(responseText);

      const user = result.data?.user || result.user || result.data;

      if (!user) {
        throw new Error("User information not found");
      }

      if (user.isModerator) {
        router.push("/moderator/profile");
      } else if (user.isAdmin) {
        router.push("/dashboard/profile");
      } else {
        router.push("/customer/profile");
      }
    } catch (error) {
      console.error("Account navigation error:", error);
      alert("Account যাচাই করা যাচ্ছে না। আবার চেষ্টা করুন।");
    } finally {
      setAccountLoading(false);
    }
  };

  const contacts = [
    { icon: MapPin, text: store.address },
    { icon: Phone, text: store.phone },
    { icon: Mail, text: store.storeEmail },
    { icon: Clock, text: "Everyday: 9 AM - 10 PM" },
  ];

  return (
    <footer className="mt-10 border-t-4 border-primary bg-light-bg">
      <div className="mx-auto max-w-7xl px-4 pt-10">
        {/* Shopping Banner */}
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl bg-primary p-6 text-center text-white sm:flex-row sm:text-left">
          <div>
            <h3 className="text-xl font-bold">নতুন অফার দেখেছেন?</h3>

            <p className="mt-1 text-sm text-white/80">
              পছন্দের পণ্য কিনুন সেরা দামে।
            </p>
          </div>

          <Link
            href="/shop"
            className="flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-primary transition hover:gap-3"
          >
            Shop Now
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      {/* Footer Content */}
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        {/* Store Information */}
        <div>
          <img
            src={store.logoUrl}
            alt={store.storeName}
            className="h-20 w-auto object-contain mix-blend-multiply"
          />

          <h3 className="mt-3 font-bold text-secondary">{store.storeName}</h3>

          <p className="mt-2 max-w-xs text-sm leading-7">{store.description}</p>
        </div>

        {/* Link Sections */}
        {columns.map((column) => (
          <div key={column.title}>
            <h3 className="font-bold text-secondary">{column.title}</h3>

            <div className="mt-2 h-1 w-10 rounded-full bg-primary" />

            <div className="mt-5 flex flex-col items-start gap-3 text-sm">
              {column.title === "Customer Service" && (
                <button
                  type="button"
                  onClick={handleAccount}
                  disabled={accountLoading}
                  className="transition hover:translate-x-1 hover:text-primary disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {accountLoading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 size={14} className="animate-spin" />
                      Loading...
                    </span>
                  ) : (
                    "My Account"
                  )}
                </button>
              )}

              {column.links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="transition hover:translate-x-1 hover:text-primary"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        ))}

        {/* Contact Information */}
        <div>
          <h3 className="font-bold text-secondary">Contact Information</h3>

          <div className="mt-2 h-1 w-10 rounded-full bg-primary" />

          <div className="mt-5 space-y-3 text-sm">
            {contacts.map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <span className="rounded-full bg-white p-2 text-primary shadow-sm">
                  <Icon size={16} />
                </span>

                {text}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-primary/15">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs sm:flex-row">
          <p>© 2026 {store.storeName}. All rights reserved.</p>

          <p>
            Designed & Developed by{" "}
            <a
              href="https://www.facebook.com/YOUR_PROFILE"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary transition"
            >
              Arafat Rahman
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
