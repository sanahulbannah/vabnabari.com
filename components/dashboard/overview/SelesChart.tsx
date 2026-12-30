"use client";

import { ShoppingBag, Wallet } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { BarChart } from "@mui/x-charts/BarChart";

type Order = {
  id: number | string;
  createdAt?: string;
  updatedAt: string;
  grandTotal: number | string;
  paymentStatus?: string;
};

export default function SelesChart() {
  const [selectedPeriod, setSelectedPeriod] = useState("7");
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const getData = async () => {
      try {
        const allOrders: Order[] = [];
        let page = 1;
        let totalPages = 1;

        do {
          const res = await fetch(
            `${process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api"}/orders?page=${page}&limit=100`,
            {
              method: "GET",
              credentials: "include",
              headers: {
                "Content-Type": "application/json",
              },
              cache: "no-store",
            },
          );

          if (!res.ok) throw new Error("Failed to fetch orders");

          const result = await res.json();
          if (Array.isArray(result.data)) allOrders.push(...result.data);

          totalPages = Math.max(1, Number(result.pagination?.totalPages || 1));
          page += 1;
        } while (page <= totalPages);

        if (!cancelled) setOrders(allOrders);
      } catch (error) {
        if (!cancelled) console.error("Order fetching error:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    getData();

    return () => {
      cancelled = true;
    };
  }, []);

  // Filter orders according to selected period
  const filteredOrders = useMemo(() => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    let startDate = new Date();

    if (selectedPeriod === "365") {
      startDate = new Date(today.getFullYear(), 0, 1);
    } else {
      startDate.setHours(0, 0, 0, 0);
      startDate.setDate(startDate.getDate() - (Number(selectedPeriod) - 1));
    }

    return orders.filter((item) => {
      const date = new Date(item.createdAt ?? item.updatedAt);

      return (
        !Number.isNaN(date.getTime()) && date >= startDate && date <= today
      );
    });
  }, [orders, selectedPeriod]);

  const paidOrders = useMemo(
    () => filteredOrders.filter((order) => order.paymentStatus === "paid"),
    [filteredOrders],
  );

  const chartData = useMemo(() => {
    const today = new Date();
    const grouped: Record<string, number> = {};

    const getDateKey = (date: Date) => {
      return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("-");
    };

    if (selectedPeriod === "365") {
      const labels = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
      ];

      const values = Array(12).fill(0);

      paidOrders.forEach((order) => {
        const month = new Date(order.createdAt ?? order.updatedAt).getMonth();
        values[month] += Number(order.grandTotal) || 0;
      });

      return { labels, values };
    }
    if (selectedPeriod === "90") {
      const labels: string[] = [];
      const values: number[] = [];
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - 89);

      for (let i = 0; i < 90; i += 7) {
        const weekStart = new Date(start);
        weekStart.setDate(start.getDate() + i);

        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);

        labels.push(`${weekStart.getDate()}/${weekStart.getMonth() + 1}`);
        values.push(0);

        paidOrders.forEach((order) => {
          const date = new Date(order.createdAt ?? order.updatedAt);

          if (date >= weekStart && date <= weekEnd && date <= today) {
            values[values.length - 1] += Number(order.grandTotal) || 0;
          }
        });
      }

      return { labels, values };
    }

    const days = Number(selectedPeriod);
    const labels: string[] = [];
    const values: number[] = [];

    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (days - 1));

    for (let i = 0; i < days; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);

      const key = getDateKey(date);

      labels.push(`${date.getDate()}/${date.getMonth() + 1}`);

      grouped[key] = 0;
    }

    paidOrders.forEach((order) => {
      const date = new Date(order.createdAt ?? order.updatedAt);
      const key = getDateKey(date);

      if (key in grouped) {
        grouped[key] += Number(order.grandTotal) || 0;
      }
    });

    Object.values(grouped).forEach((value) => {
      values.push(value);
    });

    return { labels, values };
  }, [paidOrders, selectedPeriod]);

  const totalOrders = filteredOrders.length;

  const totalRevenue = paidOrders.reduce(
    (total, order) => total + (Number(order.grandTotal) || 0),
    0,
  );

  const averageOrderValue =
    paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;

  return (
    <section
      data-aos="fade-up"
      className="rounded-xl border border-[#D64E3D]/15 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-base font-bold text-black">Sales Overview</h3>
          <p className="mt-1 text-sm text-[#777777]">
            Your store sales performance
          </p>
        </div>

        <select
          value={selectedPeriod}
          onChange={(e) => setSelectedPeriod(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-600 outline-none focus:border-[#D64E3D]"
        >
          <option value="7">Last 7 Days</option>
          <option value="30">Last 30 Days</option>
          <option value="90">Last 3 Months</option>
          <option value="365">This Year</option>
        </select>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_220px]">
        {/* Chart */}
        <div className="min-w-0">
          <div className="mb-5">
            <p className="text-sm text-gray-500">Total Revenue</p>
            <h2 className="mt-1 text-2xl font-bold text-black">
              ৳
              {totalRevenue.toLocaleString("en-BD", {
                maximumFractionDigits: 2,
              })}
            </h2>
          </div>

          {loading ? (
            <div className="flex h-[300px] items-center justify-center text-sm text-gray-400">
              Loading sales data...
            </div>
          ) : (
            <div className="w-full overflow-hidden">
              <BarChart
                height={300}
                xAxis={[
                  {
                    scaleType: "band",
                    data: chartData.labels,
                    tickLabelStyle: {
                      fontSize: 11,
                    },
                  },
                ]}
                yAxis={[
                  {
                    valueFormatter: (value: number) =>
                      `৳${value.toLocaleString("en-BD")}`,
                  },
                ]}
                series={[
                  {
                    data: chartData.values,
                    label: "Sales",
                    color: "#D64E3D",
                    valueFormatter: (value) =>
                      `৳${(value ?? 0).toLocaleString("en-BD")}`,
                  },
                ]}
                grid={{ horizontal: true }}
                borderRadius={6}
                margin={{
                  left: 65,
                  right: 15,
                  top: 20,
                  bottom: 40,
                }}
              />
            </div>
          )}
        </div>

        {/* Side Info */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
          <div className="rounded-xl bg-[#FFF5F2] p-4">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#D64E3D]">
              <ShoppingBag size={18} />
            </div>

            <p className="text-xs text-gray-500">Total Orders</p>

            <h3 className="mt-1 text-xl font-bold text-black">
              {loading ? "..." : totalOrders.toLocaleString("en-BD")}
            </h3>
          </div>

          <div className="rounded-xl bg-[#FFF5F2] p-4">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#D64E3D]">
              <Wallet size={18} />
            </div>

            <p className="text-xs text-gray-500">Average Order Value</p>

            <h3 className="mt-1 text-xl font-bold text-black">
              ৳
              {loading
                ? "..."
                : averageOrderValue.toLocaleString("en-BD", {
                    maximumFractionDigits: 2,
                  })}
            </h3>
          </div>
        </div>
      </div>
    </section>
  );
}
