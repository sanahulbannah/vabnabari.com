
"use client";

import {
  Menu,
  Search,
  Bell,
  ChevronDown,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";

interface TopbarProps {
  onOpenSidebar: () => void;
}

export default function Topbar({ onOpenSidebar }: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between gap-3 border-b border-[#D64E3D]/15 bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onOpenSidebar}
          className="bg-transparent rounded-lg p-2 text-[#D64E3D] transition hover:bg-[#FFF5F2] md:hidden"
        >
          <Menu size={22} />
        </button>

        <div className="hidden min-w-0 sm:block">
          <h1 className="text-lg font-bold text-black">
            Admin Dashboard
          </h1>
          <p className="text-xs text-[#555555]">
            Manage your store
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        <Link
          href="/"
          target="_blank"
          className="hidden items-center gap-2 rounded-lg border border-[#D64E3D]/20 px-3 py-2 text-xs font-medium text-[#D64E3D] transition hover:bg-[#FFF5F2] sm:flex"
        >
          <ExternalLink size={15} />
          Visit Website
        </Link>

        <button
          className="bg-transparent relative rounded-lg p-2 text-[#555555] transition hover:bg-[#FFF5F2] hover:text-[#D64E3D]"
          aria-label="Notifications"
        >
          <Bell size={20} />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#D64E3D] ring-2 ring-white" />
        </button>

        <div className="hidden h-8 border-l border-[#D64E3D]/15 sm:block" />

        <button className="bg-transparent flex items-center gap-2 rounded-lg p-1.5 transition hover:bg-[#FFF5F2]">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#D64E3D] text-sm font-bold text-white">
            A
          </div>

          <div className="hidden text-left sm:block">
            <p className="text-xs font-semibold text-black">
              Administrator
            </p>
            <p className="text-[10px] text-[#555555]">Admin</p>
          </div>

          <ChevronDown size={15} className="hidden text-[#555555] sm:block" />
        </button>
      </div>
    </header>
  );
}
