
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Heart,
  Menu,
  Search,
  ShoppingCart,
  User,
  X,
} from "lucide-react";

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

  const cartCount = carts.reduce(
    (total, item) => total + item.quantity,
    0,
  );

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
          description:
            setting.description || "আপনার কেনাকাটার আস্থাঘর",
        });
      } catch (error) {
        console.error("Header settings error:", error);
      }
    };

    getSettings();
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const handleAccount = async () => {
    if (accountLoading) return;

    setAccountLoading(true);

    try {
      const res = await fetch(`${API_URL}/me`, {
        method: "GET",
        credentials: "include",
      });

      if (res.status === 401) {
        router.push("/login");
        return;
      }

      if (!res.ok) {
        throw new Error(`API Error: ${res.status}`);
      }

      const result = await res.json();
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
      <div className="bg-primary px-3 py-2 text-center text-[11px] leading-relaxed text-white sm:text-xs">
        {store.storeName} এ স্বাগতম! {store.description}
      </div>

      <header className="sticky top-0 z-40 border-b border-gray-100 bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-3 sm:px-4">
          <div className="flex flex-wrap items-center justify-between gap-y-3 py-3 lg:flex-nowrap lg:gap-6">
            {/* Logo and Mobile Menu */}
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                title="Menu"
                aria-label="মেনু"
                aria-expanded={open}
                className="shrink-0 rounded-lg bg-light-bg p-2 text-primary transition hover:bg-primary hover:text-white lg:hidden"
              >
                {open ? <X size={20} /> : <Menu size={20} />}
              </button>

              <Link
                href="/"
                className="flex min-w-0 items-center"
              >
                <Image
                  src={store.logoUrl}
                  alt={store.storeName}
                  width={180}
                  height={75}
                  priority
                  unoptimized
                  className="h-10 w-auto max-w-[125px] object-contain sm:h-12 sm:max-w-[155px] lg:h-14 lg:max-w-[180px]"
                />
              </Link>
            </div>

            {/* Actions */}
            <div className="flex shrink-0 items-center gap-1 sm:gap-3 lg:order-3">
              {actions.map(({ label, href, icon: Icon, count }) => (
                <Link
                  key={href}
                  href={href}
                  title={label}
                  className="group flex min-w-9 flex-col items-center text-secondary"
                >
                  <span className="relative rounded-full p-2 transition group-hover:bg-light-bg group-hover:text-primary">
                    <Icon size={20} />

                    {count > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white ring-2 ring-white">
                        {count > 99 ? "99+" : count}
                      </span>
                    )}
                  </span>

                  <span className="hidden text-[11px] sm:block">
                    {label}
                  </span>
                </Link>
              ))}

              <button
                type="button"
                onClick={handleAccount}
                disabled={accountLoading}
                title="Account"
                className="group flex min-w-9 flex-col items-center text-secondary disabled:opacity-60"
              >
                <span className="rounded-full p-2 transition group-hover:bg-light-bg group-hover:text-primary">
                  <User size={20} />
                </span>

                <span className="hidden text-[11px] sm:block">
                  {accountLoading ? "Loading..." : "Account"}
                </span>
              </button>
            </div>

            {/* Search */}
            <form
              action="/shop"
              method="GET"
              className="order-last flex w-full items-center rounded-full border-2 border-primary/20 bg-white p-1 transition focus-within:border-primary lg:order-2 lg:w-auto lg:flex-1"
            >
              <Search
                size={18}
                className="ml-3 shrink-0 text-gray-400"
              />

              <input
                type="search"
                name="search"
                placeholder="পণ্য খুঁজুন..."
                className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-gray-700 outline-none"
              />

              <button
                type="submit"
                className="shrink-0 rounded-full bg-primary px-4 py-2 text-xs text-white transition hover:opacity-90 sm:px-5 sm:text-sm"
              >
                Search
              </button>
            </form>
          </div>
        </div>

        {/* Navigation */}
        <nav
          className={`${
            open ? "block" : "hidden"
          } border-t border-gray-100 bg-white lg:block`}
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3 lg:flex-row lg:justify-center lg:gap-3 lg:py-2">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={`rounded-full px-5 py-2.5 text-sm transition lg:py-2 ${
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
