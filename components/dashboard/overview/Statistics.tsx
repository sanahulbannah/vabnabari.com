/* eslint-disable @typescript-eslint/no-explicit-any */

"use client";

import { Package, ShoppingBag, Wallet, Users } from "lucide-react";
import { useEffect, useState } from "react";

export default function Statistics() {
  const [statistics, setStatistics] = useState<any[]>([]);

  useEffect(() => {
    let cancelled = false;

    const getData = async () => {
      try {
        const apiUrl =
          process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";
        const res = await fetch(`${apiUrl}/products`);

        const orderRes = await fetch(`${apiUrl}/orders?page=1&limit=100`, {
          credentials: "include",
        });

        const result = await res.json();
        const orderResult = await orderRes.json();

        if (!res.ok) {
          throw new Error("Products load failed");
        }

        if (!orderRes.ok) {
          throw new Error("Orders load failed");
        }

        if (cancelled) return;

        const firstPageOrders = Array.isArray(orderResult.data)
          ? orderResult.data
          : [];

        const totalPages = Math.max(
          1,
          Number(orderResult.pagination?.totalPages || 1),
        );

        const remainingPages = await Promise.all(
          Array.from({ length: totalPages - 1 }, (_, index) =>
            fetch(`${apiUrl}/orders?page=${index + 2}&limit=100`, {
              credentials: "include",
            }).then(async (response) => {
              if (!response.ok) {
                throw new Error("Orders load failed");
              }

              const pageResult = await response.json();
              return Array.isArray(pageResult.data) ? pageResult.data : [];
            }),
          ),
        );

        const orders = [firstPageOrders, ...remainingPages].flat();

        let revenue = 0;
        const customers: string[] = [];

        orders.forEach((order: any) => {
          if (order.customerPhone && !customers.includes(order.customerPhone)) {
            customers.push(order.customerPhone);
          }

          if (order.paymentStatus === "paid") {
            revenue += Number(order.grandTotal || 0);
          }
        });

        const product = {
          title: "Total Products",
          value: result.data.length,
          icon: Package,
        };

        const totalOrders = {
          title: "Total Orders",
          value: orderResult.pagination?.total ?? orders.length,
          icon: ShoppingBag,
        };

        const totalRevenue = {
          title: "Total Revenue",
          value: `৳${revenue.toLocaleString("en-IN")}`,
          icon: Wallet,
        };

        const totalCustomers = {
          title: "Total Customers",
          value: customers.length,
          icon: Users,
        };

        setStatistics([product, totalOrders, totalRevenue, totalCustomers]);
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to fetch statistics:", error);
        }
      }
    };

    getData();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {statistics.map((item, index) => {
        const Icon = item.icon;

        return (
          <div
            key={item.title}
            data-aos="fade-up"
            data-aos-delay={index * 80}
            className="rounded-xl border border-[#D64E3D]/15 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#555555]">{item.title}</p>

                <h3 className="mt-3 text-2xl font-bold text-black">
                  {item.value}
                </h3>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FFF5F2] text-[#D64E3D]">
                <Icon size={23} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
