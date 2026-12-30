import RecentOrders from "@/components/dashboard/overview/RecentOrders";
import SelesChart from "@/components/dashboard/overview/SelesChart";
import Statistics from "@/components/dashboard/overview/Statistics";
import { Clock, CheckCircle2 } from "lucide-react";

export const instant = false;

export const sales = [
  { day: "Mon", value: 35 },
  { day: "Tue", value: 55 },
  { day: "Wed", value: 42 },
  { day: "Thu", value: 75 },
  { day: "Fri", value: 58 },
  { day: "Sat", value: 90 },
  { day: "Sun", value: 68 },
];

export default function DashboardPage() {
  return (
    <div className="space-y-7 bg-[#FFF5F2]">
      {/* Header */}
      <div
        data-aos="fade-up"
        className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
      >
        <div>
          <p className="mb-1 text-sm text-[#555555]">Overview</p>
          <h2 className="text-2xl font-bold text-black">Dashboard</h2>
          <p className="mt-2 text-sm text-[#555555]">
            Welcome to your store administration panel.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-[#D64E3D]/15 bg-white px-4 py-2.5 text-sm text-[#555555] shadow-sm">
          <Clock size={16} className="text-[#D64E3D]" />
          <span>Last updated: Today</span>
        </div>
      </div>

      {/* Statistics */}
      <div data-aos="fade-up">
        <Statistics />
      </div>

      {/* Sales Overview */}
      <SelesChart />

      {/* Recent Orders */}
      <RecentOrders />
    </div>
  );
}
