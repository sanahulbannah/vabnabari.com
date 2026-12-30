import type { ReactNode } from "react";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import AosProvider from "@/components/dashboard/aos-provider";


export const instant = false;

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <>
      <AosProvider />
      <DashboardShell>{children}</DashboardShell>
    </>
  );
}