"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

import Sidebar from "./sidebar";
import Topbar from "./topbar";

interface DashboardShellProps {
  children: React.ReactNode;
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

export default function DashboardShell({ children }: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);

  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    let active = true;

    async function checkAdmin() {
      if (isPending) return;

      if (!session) {
        router.replace("/login");
        return;
      }

      try {
        setChecking(true);

        const response = await fetch(`${API_URL}/me`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Authentication failed");
        }

        const result = await response.json();

        const roles: string[] = result.user?.roles ?? [];

        if (!roles.includes("ADMIN")) {
          await authClient.signOut();
          router.replace("/login");
          return;
        }

        if (active) {
          setAuthorized(true);
        }
      } catch (error) {
        console.error("Dashboard authentication failed:", error);

        await authClient.signOut();

        router.replace("/login");
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    }

    void checkAdmin();

    return () => {
      active = false;
    };
  }, [session, isPending, router]);

  if (isPending || checking || !authorized) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#FFF5F2]">
        <p className="text-sm font-medium text-[#D64E3D]">
          Checking authorization...
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#FFF5F2]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenSidebar={() => setSidebarOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div data-aos="fade-up">{children}</div>
        </main>
      </div>
    </div>
  );
}
