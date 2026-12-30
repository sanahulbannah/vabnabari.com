"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, Menu, Search, ShoppingCart, User, X } from "lucide-react";

import { useCartStore } from "@/stores/cart-store";
import { useWishStore } from "@/stores/wishStore";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

const links = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "Categories", href: "/categories" },
  { label: "Contact", href: "/contact" },
];

type StoreSettings = {
  storeName: string;
  logoUrl: string;
  description: string;
};

export default function Header() {
  const [open, setOpen] = useState(false);
  const [accountLoading, setAccountLoading] = useState(false);

  const [store, setStore] = useState<StoreSettings>({
    storeName: "Vabna Bari",
    logoUrl: "/logo.png",
    description: "আপনার কেনাকাটার আস্থাঘর",
  });

  const pathname = usePathname();
  const router = useRouter();

  const carts = useCartStore((state) => state.carts);
  const wishs = useWishStore((state) => state.wishs);

  const cartCount = carts.reduce((total, item) => total + item.quantity, 0);

  const wishCount = wishs.length;

  useEffect(() => {
    const getSettings = async () => {
      try {
        const res = await fetch(`${API_URL}/setting`);

        if (!res.ok) return;

        const data = await res.json();
        const setting = data.setting || data.data || data;

        setStore({
          storeName: setting.storeName || "Vabna Bari",
          logoUrl: setting.logoUrl || "/logo.png",
          description: setting.description || "আপনার কেনাকাটার আস্থাঘর",
        });
      } catch (error) {
        console.error("Header settings error:", error);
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
      });

      const responseText = await res.text();

      console.log("Account API Status:", res.status);
      console.log("Account API Response:", responseText);

      if (res.status === 401) {
        router.push("/login");
        return;
      }

      if (!res.ok) {
        throw new Error(`API Error: ${res.status} - ${responseText}`);
      }

      const result = JSON.parse(responseText);
      const user = result.user;

      if (!result.success || !user) {
        throw new Error("Invalid account response");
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
  const actions = [
    {
      label: "Wishlist",
      href: "/wishlist",
      icon: Heart,
      count: wishCount,
    },
    {
      label: "Cart",
      href: "/cart",
      icon: ShoppingCart,
      count: cartCount,
    },
  ];

  return (
    <>
      <div className="bg-primary px-4 py-2 text-center text-xs text-white">
        {store.storeName} এ স্বাগতম! {store.description}
      </div>

      <header className="sticky top-0 z-40 border-b border-gray-100 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOpen(!open)}
              title="Menu"
              aria-label="মেনু"
              className="rounded-lg bg-light-bg p-2 text-primary lg:hidden"
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>

            <Link href="/">
              <img
                src={store.logoUrl}
                alt={store.storeName}
                className="h-14 w-auto object-contain md:h-16"
              />
            </Link>
          </div>

          <form
            action="/shop"
            method="GET"
            className="order-last flex w-full items-center rounded-full border-2 border-primary/20 bg-white p-1 transition focus-within:border-primary md:order-none md:max-w-xl md:flex-1"
          >
            <Search size={18} className="ml-3 shrink-0 text-gray-400" />

            <input
              type="search"
              name="search"
              placeholder="পণ্য খুঁজুন..."
              className="min-w-0 flex-1 bg-transparent px-3 text-sm text-gray-700 outline-none"
            />

            <button
              type="submit"
              className="rounded-full bg-primary px-5 py-2 text-sm text-white transition hover:opacity-90"
            >
              Search
            </button>
          </form>

          <div className="flex items-center gap-2 sm:gap-4">
            {actions.map(({ label, href, icon: Icon, count }) => (
              <Link
                key={href}
                href={href}
                title={label}
                className="group flex flex-col items-center text-secondary"
              >
                <span className="relative rounded-full p-2 transition group-hover:bg-light-bg group-hover:text-primary">
                  <Icon size={21} />

                  {count > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
                      {count > 99 ? "99+" : count}
                    </span>
                  )}
                </span>

                <span className="hidden text-[11px] sm:block">{label}</span>
              </Link>
            ))}

            <button
              type="button"
              onClick={handleAccount}
              disabled={accountLoading}
              title="Account"
              className="group flex flex-col items-center text-secondary disabled:opacity-60"
            >
              <span className="rounded-full p-2 transition group-hover:bg-light-bg group-hover:text-primary">
                <User size={21} />
              </span>

              <span className="hidden text-[11px] sm:block">
                {accountLoading ? "Loading..." : "Account"}
              </span>
            </button>
          </div>
        </div>

        <nav
          className={`${
            open ? "block" : "hidden"
          } border-t border-gray-100 lg:block`}
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-2 lg:flex-row lg:justify-center lg:gap-3">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={`rounded-full px-5 py-2 text-sm transition ${
                  pathname === link.href
                    ? "bg-primary text-white"
                    : "text-secondary hover:bg-light-bg hover:text-primary"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </nav>
      </header>
    </>
  );
}
