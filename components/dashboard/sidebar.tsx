"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Layers,
  Ruler,
  ShoppingCart,
  Users,
  Percent,
  UserRound,
  CreditCard,
  Truck,
  ChartNoAxesCombined,
  Settings,
  UserCircle,
  Globe,
  X,
} from "lucide-react";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

const menuItems = [
  { name: "ড্যাশবোর্ড", href: "/dashboard", icon: LayoutDashboard },
  { name: "পণ্যসমূহ", href: "/dashboard/products", icon: Package },
  { name: "ক্যাটাগরি", href: "/dashboard/categories", icon: Layers },
  { name: "পরিমাপের একক", href: "/dashboard/units", icon: Ruler },
  { name: "অর্ডারসমূহ", href: "/dashboard/orders", icon: ShoppingCart },
  { name: "মডারেটর", href: "/dashboard/moderators", icon: Users },
  { name: "কমিশন", href: "/dashboard/commissions", icon: Percent },
  { name: "কমিশনের নিয়ম", href: "/dashboard/commission-rules", icon: Percent },
  { name: "গ্রাহক", href: "/dashboard/customers", icon: UserRound },
  { name: "পেমেন্ট", href: "/dashboard/payments", icon: CreditCard },
  { name: "ডেলিভারি", href: "/dashboard/delivery", icon: Truck },
  { name: "রিপোর্ট", href: "/dashboard/reports", icon: ChartNoAxesCombined },
  { name: "সেটিংস", href: "/dashboard/settings", icon: Settings },
  { name: "আমার প্রোফাইল", href: "/dashboard/profile", icon: UserCircle },
];

export default function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-65 flex-col border-r border-white/10 bg-black text-white transition-transform duration-300 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo Header */}

        <div className="flex h-19 shrink-0 bg-white items-center justify-center border-b border-white/10 px-5">
          <Link
            href="/dashboard"
            onClick={onClose}
            className="relative flex h-full w-full items-center justify-center transition-opacity hover:opacity-80"
          >
            <div className="relative h-14.5 w-47.5">
              <Image
                src="/vabnabari-logo.png"
                alt="Vabna Bari Logo"
                fill
                priority
                sizes="190px"
                className="object-contain"
              />
            </div>
          </Link>

          <button
            onClick={onClose}
            className="absolute right-3 rounded-lg bg-transparent p-2 text-white/70 hover:bg-white/10 md:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Menu */}
        <div className="flex-1 overflow-y-auto px-3 py-5">
          <p className="mb-3 px-3 text-[14px] font-semibold tracking-wide text-[#D64E3D]/80">
            প্রধান মেনু
          </p>

          <nav className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;

              const active =
                item.href === "/dashboard"
                  ? pathname === item.href
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={onClose}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[16px] font-medium transition-all ${
                    active
                      ? "bg-[#D64E3D] text-white shadow-sm"
                      : "text-white/75 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          <div className="my-5 border-t border-white/10" />

          <p className="mb-3 px-3 text-[14px] font-semibold tracking-wide text-[#D64E3D]/80">
            ওয়েবসাইট পরিচালনা
          </p>

          <Link
            href="/dashboard/website-content"
            onClick={onClose}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[16px] font-medium transition-all ${
              pathname.startsWith("/dashboard/website-content")
                ? "bg-[#D64E3D] text-white"
                : "text-white/75 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Globe size={18} strokeWidth={1.8} />
            ওয়েবসাইটের কনটেন্ট
          </Link>
        </div>

        {/* Admin Profile */}
        <div className="shrink-0 border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#D64E3D] text-sm font-bold text-white">
              অ
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">প্রশাসক</p>
              <p className="text-xs text-white/50">অ্যাডমিন প্যানেল</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
