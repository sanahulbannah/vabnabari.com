"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Eye, ShoppingBag } from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

type OrderRow = {
  id: string;
  customerName: string;
  createdAt: string;
  grandTotal: string | number;
  paymentStatus: string;
};

export default function RecentOrders() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadOrders() {
      try {
        const res = await fetch(`${API_URL}/orders?limit=10`, {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          cache: "no-store",
        });

        if (!res.ok) {
          throw new Error("Failed to fetch orders");
        }

        const result = await res.json();
        if (!cancelled) {
          setOrders(Array.isArray(result.data) ? result.data : []);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Recent orders fetch error:", err);
          setError("Orders লোড করা যায়নি");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadOrders();

    return () => {
      cancelled = true;
    };
  }, []);

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "paid":
      case "completed":
      case "delivered":
        return "bg-green-50 text-green-700 ring-green-600/15";

      case "pending":
        return "bg-amber-50 text-amber-700 ring-amber-600/15";

      case "failed":
      case "cancelled":
        return "bg-red-50 text-red-700 ring-red-600/15";

      default:
        return "bg-blue-50 text-blue-700 ring-blue-600/15";
    }
  };

  return (
    <section
      data-aos="fade-up"
      className="overflow-hidden rounded-xl border border-[#D64E3D]/15 bg-white shadow-sm"
    >
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF0EC] text-[#D64E3D]">
            <ShoppingBag size={21} />
          </div>

          <div>
            <h3 className="text-base font-bold text-black">Recent Orders</h3>
            <p className="mt-1 text-sm text-gray-500">
              Latest orders from your customers
            </p>
          </div>
        </div>

        <Link
          href="/dashboard/orders"
          className="flex w-fit items-center gap-2 rounded-lg border border-[#D64E3D]/20 px-4 py-2 text-sm font-semibold text-[#D64E3D] transition hover:bg-[#FFF5F2]"
        >
          View All
          <ArrowRight size={15} />
        </Link>
      </div>

      {/* Orders Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[650px] text-left text-sm">
          <thead className="bg-[#FFF8F6] text-xs text-gray-500">
            <tr>
              <th className="px-6 py-4 font-semibold">Order ID</th>
              <th className="px-6 py-4 font-semibold">Customer</th>
              <th className="px-6 py-4 font-semibold">Date</th>
              <th className="px-6 py-4 font-semibold">Amount</th>
              <th className="px-6 py-4 font-semibold">Payment Status</th>
              <th className="px-6 py-4 text-right font-semibold">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-6 py-12 text-center text-sm text-gray-400"
                >
                  Loading recent orders...
                </td>
              </tr>
            ) : error ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-6 py-12 text-center text-sm text-red-500"
                >
                  {error}
                </td>
              </tr>
            ) : orders.length > 0 ? (
              orders.map((order) => (
                <tr
                  key={order.id}
                  className="transition-colors hover:bg-[#FFF9F7]"
                >
                  <td className="px-6 py-4">
                    <span className="font-semibold text-[#D64E3D]">
                      #{order.id}
                    </span>
                  </td>

                  <td className="px-6 py-4">
                    <p className="font-medium text-gray-800">
                      {order.customerName}
                    </p>
                  </td>

                  <td className="px-6 py-4 text-gray-500">
                    {new Date(order.createdAt).toLocaleString("en-BD", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: true,
                    })}
                  </td>

                  <td className="px-6 py-4 font-semibold text-gray-800">
                    ৳{Number(order.grandTotal).toLocaleString("en-BD")}
                  </td>

                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${getStatusColor(
                        order.paymentStatus,
                      )}`}
                    >
                      {order.paymentStatus}
                    </span>
                  </td>

                  <td className="px-6 py-4 text-right">
                    <Link
                      href="/dashboard/orders"
                      aria-label={`View ${order.id}`}
                      className="inline-flex rounded-lg p-2 text-gray-500 transition hover:bg-[#FFF0EC] hover:text-[#D64E3D]"
                    >
                      <Eye size={17} />
                    </Link>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-6 py-14 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF0EC] text-[#D64E3D]">
                    <ShoppingBag size={22} />
                  </div>
                  <p className="mt-3 font-semibold text-gray-700">
                    No orders found
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    Your recent orders will appear here.
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      {orders.length > 0 && (
        <div className="border-t border-gray-100 bg-[#FFFCFB] px-6 py-3">
          <p className="text-xs text-gray-500">
            Showing latest {orders.length} orders
          </p>
        </div>
      )}
    </section>
  );
}
