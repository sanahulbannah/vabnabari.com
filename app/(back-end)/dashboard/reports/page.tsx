"use client";

import { useEffect, useState } from "react";
import {
  Download,
  Printer,
  ShoppingCart,
  Wallet,
  Package,
  Clock3,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Truck,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

const currency = (value: number) => `৳${value.toLocaleString("en-BD")}`;

const numberFormat = (value: number) => value.toLocaleString("en-BD");

type Product = {
  id: string;
  name: string;
  status: boolean;
  productVariantByProductId?: {
    id: string;
    stockQuantity: number | string;
    reservedQuantity: number | string;
    lowStockAlert: number | string;
  }[];
};

type Order = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  grandTotal: number | string;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
};

const statusList = [
  {
    label: "Pending",
    value: "pending",
    color: "bg-amber-500",
    icon: Clock3,
  },
  {
    label: "Confirmed",
    value: "confirmed",
    color: "bg-indigo-500",
    icon: CheckCircle2,
  },
  {
    label: "Processing",
    value: "processing",
    color: "bg-blue-500",
    icon: RotateCcw,
  },
  {
    label: "Shipped",
    value: "shipped",
    color: "bg-violet-500",
    icon: Truck,
  },
  {
    label: "Delivered",
    value: "delivered",
    color: "bg-green-500",
    icon: CheckCircle2,
  },
  {
    label: "Cancelled",
    value: "cancelled",
    color: "bg-red-500",
    icon: XCircle,
  },
  {
    label: "Returned",
    value: "returned",
    color: "bg-orange-500",
    icon: RotateCcw,
  },
];

export default function ReportsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const getReports = async () => {
      try {
        setLoading(true);
        setError("");

        const productRes = await fetch(`${API_URL}/products`, {
          credentials: "include",
        });

        const productResult = await productRes.json();

        if (!productRes.ok || !productResult.success) {
          throw new Error("পণ্যের তথ্য লোড করা যায়নি");
        }

        setProducts(productResult.data || []);

        let allOrders: Order[] = [];
        let currentPage = 1;
        let totalPages = 1;

        while (currentPage <= totalPages) {
          const orderRes = await fetch(
            `${API_URL}/orders?page=${currentPage}&limit=100`,
            {
              credentials: "include",
            },
          );

          const orderResult = await orderRes.json();

          if (!orderRes.ok || !orderResult.success) {
            throw new Error("অর্ডারের তথ্য লোড করা যায়নি");
          }

          allOrders = [...allOrders, ...(orderResult.data || [])];

          totalPages = orderResult.pagination?.totalPages || 1;
          currentPage++;
        }

        setOrders(allOrders);
      } catch (error) {
        console.error("REPORT ERROR:", error);

        setError(
          error instanceof Error
            ? error.message
            : "রিপোর্ট লোড করতে সমস্যা হয়েছে",
        );
      } finally {
        setLoading(false);
      }
    };

    getReports();
  }, []);

  const totalProducts = products.length;

  const activeProducts = products.filter(
    (product) => product.status === true,
  ).length;

  const inactiveProducts = products.filter(
    (product) => product.status === false,
  ).length;

  let totalStock = 0;
  let lowStockCount = 0;

  products.forEach((product) => {
    product.productVariantByProductId?.forEach((variant) => {
      const stock = Number(variant.stockQuantity || 0);
      const reserved = Number(variant.reservedQuantity || 0);
      const available = Math.max(0, stock - reserved);
      const alert = Number(variant.lowStockAlert || 0);

      totalStock += available;

      if (available <= alert) {
        lowStockCount++;
      }
    });
  });

  const totalOrders = orders.length;

  const getStatusCount = (status: string) =>
    orders.filter((order) => order.orderStatus === status).length;

  const deliveredOrders = orders.filter(
    (order) => order.orderStatus === "delivered",
  );

  const totalSales = deliveredOrders.reduce(
    (total, order) => total + Number(order.grandTotal || 0),
    0,
  );

  const averageOrder =
    deliveredOrders.length > 0 ? totalSales / deliveredOrders.length : 0;

  // Export CSV
  const exportCSV = () => {
    const rows = [
      ["রিপোর্ট", "পরিমাণ"],
      ["মোট পণ্য", totalProducts],
      ["Active পণ্য", activeProducts],
      ["Inactive পণ্য", inactiveProducts],
      ["মোট Available Stock", totalStock],
      ["Low Stock Variant", lowStockCount],
      ["মোট অর্ডার", totalOrders],
      ["মোট বিক্রয়", totalSales],
      ...statusList.map((item) => [
        item.label + " অর্ডার",
        getStatusCount(item.value),
      ]),
      [],
      ["অর্ডার নম্বর", "Customer", "Phone", "Status", "Amount"],
      ...orders.map((order) => [
        order.orderNumber,
        order.customerName,
        order.customerPhone,
        order.orderStatus,
        order.grandTotal,
      ]),
      [],
      ["পণ্যের নাম", "স্টক"],
      ...products.map((product) => {
        const stock =
          product.productVariantByProductId?.reduce(
            (total, variant) =>
              total +
              Math.max(
                0,
                Number(variant.stockQuantity || 0) -
                  Number(variant.reservedQuantity || 0),
              ),
            0,
          ) || 0;

        return [product.name, stock];
      }),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = "store-report.csv";
    anchor.click();

    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-sm font-medium text-gray-500">
          রিপোর্ট লোড হচ্ছে...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-100 bg-red-50 p-5 text-sm text-red-600">
        {error}
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-6 bg-[#F8F8F8] p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 flex items-center gap-2 text-sm text-gray-500">
            <span>Dashboard</span>
            <span>/</span>
            <span className="text-[#D64E3D]">Reports</span>
          </div>

          <h1 className="text-2xl font-bold text-gray-900">
            রিপোর্ট ও বিশ্লেষণ
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            আপনার পণ্য, স্টক এবং অর্ডারের রিপোর্ট দেখুন।
          </p>
        </div>

        <div className="flex flex-wrap gap-2 print:hidden">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            <Printer size={17} />
            প্রিন্ট
          </button>

          <button
            onClick={exportCSV}
            className="inline-flex items-center gap-2 rounded-lg bg-[#D64E3D] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#bd4032]"
          >
            <Download size={17} />
            এক্সপোর্ট CSV
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            title: "মোট বিক্রয়",
            value: currency(totalSales),
            icon: Wallet,
            color: "bg-orange-50 text-orange-600",
          },
          {
            title: "মোট অর্ডার",
            value: numberFormat(totalOrders),
            icon: ShoppingCart,
            color: "bg-blue-50 text-blue-600",
          },
          {
            title: "মোট পণ্য",
            value: numberFormat(totalProducts),
            icon: Package,
            color: "bg-violet-50 text-violet-600",
          },
          {
            title: "মোট Available Stock",
            value: numberFormat(totalStock),
            icon: CheckCircle2,
            color: "bg-green-50 text-green-600",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-500">{item.title}</p>

                  <h3 className="mt-2 text-2xl font-bold text-gray-900">
                    {item.value}
                  </h3>
                </div>

                <div className={`rounded-xl p-3 ${item.color}`}>
                  <Icon size={22} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Product Summary */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-gray-900">পণ্যের রিপোর্ট</h2>

          <p className="mt-1 text-xs text-gray-500">
            আপনার স্টোরের পণ্য ও স্টকের অবস্থা।
          </p>

          <div className="mt-6 space-y-5">
            {[
              {
                label: "মোট পণ্য",
                count: totalProducts,
                color: "bg-gray-500",
              },
              {
                label: "Active পণ্য",
                count: activeProducts,
                color: "bg-green-500",
              },
              {
                label: "Inactive পণ্য",
                count: inactiveProducts,
                color: "bg-red-500",
              },
              {
                label: "Low Stock Variant",
                count: lowStockCount,
                color: "bg-amber-500",
              },
            ].map((item) => (
              <div key={item.label}>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">
                    {item.label}
                  </span>

                  <span className="text-sm font-semibold text-gray-900">
                    {numberFormat(item.count)}
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                  <div
                    style={{
                      width: `${
                        totalProducts > 0
                          ? (item.count / totalProducts) * 100
                          : 0
                      }%`,
                    }}
                    className={`h-full rounded-full ${item.color}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Order Status */}
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-gray-900">অর্ডারের রিপোর্ট</h2>

          <p className="mt-1 text-xs text-gray-500">
            বিভিন্ন Status অনুযায়ী অর্ডারের সংখ্যা।
          </p>

          <div className="mt-6 space-y-5">
            {statusList.map((item) => {
              const Icon = item.icon;
              const count = getStatusCount(item.value);

              return (
                <div key={item.value}>
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon size={16} className="text-gray-400" />

                      <span className="text-sm font-medium text-gray-700">
                        {item.label}
                      </span>
                    </div>

                    <span className="text-sm font-semibold text-gray-900">
                      {numberFormat(count)}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                    <div
                      style={{
                        width: `${
                          totalOrders > 0 ? (count / totalOrders) * 100 : 0
                        }%`,
                      }}
                      className={`h-full rounded-full ${item.color}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-gray-100 pt-4">
            <span className="text-sm text-gray-500">সর্বমোট অর্ডার</span>

            <span className="font-bold text-gray-900">
              {numberFormat(totalOrders)}
            </span>
          </div>
        </div>
      </div>

      {/* Sales Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-50 p-2.5 text-green-600">
              <Wallet size={20} />
            </div>

            <p className="text-sm font-medium text-gray-600">মোট বিক্রয়</p>
          </div>

          <h3 className="mt-4 text-2xl font-bold text-gray-900">
            {currency(totalSales)}
          </h3>

          <p className="mt-1 text-xs text-gray-400">
            Delivered অর্ডার থেকে হিসাব করা হয়েছে।
          </p>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
              <Truck size={20} />
            </div>

            <p className="text-sm font-medium text-gray-600">
              Delivered অর্ডার
            </p>
          </div>

          <h3 className="mt-4 text-2xl font-bold text-gray-900">
            {numberFormat(deliveredOrders.length)}
          </h3>

          <p className="mt-1 text-xs text-gray-400">
            সফলভাবে ডেলিভারি সম্পন্ন হয়েছে।
          </p>
        </div>

        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-violet-50 p-2.5 text-violet-600">
              <ShoppingCart size={20} />
            </div>

            <p className="text-sm font-medium text-gray-600">গড় অর্ডার মূল্য</p>
          </div>

          <h3 className="mt-4 text-2xl font-bold text-gray-900">
            {currency(averageOrder)}
          </h3>

          <p className="mt-1 text-xs text-gray-400">
            Delivered অর্ডারের গড় মূল্য।
          </p>
        </div>
      </div>

      {/* Product Table */}
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900">পণ্যের স্টক তালিকা</h2>

          <p className="mt-1 text-xs text-gray-500">
            প্রতিটি পণ্যের Available Stock।
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[500px] text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">পণ্যের নাম</th>
                <th className="px-5 py-3.5 font-medium">স্টক</th>
                <th className="px-5 py-3.5 font-medium">অবস্থা</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {products.map((product) => {
                const stock =
                  product.productVariantByProductId?.reduce(
                    (total, variant) =>
                      total +
                      Math.max(
                        0,
                        Number(variant.stockQuantity || 0) -
                          Number(variant.reservedQuantity || 0),
                      ),
                    0,
                  ) || 0;

                return (
                  <tr key={product.id} className="hover:bg-gray-50/70">
                    <td className="px-5 py-4 font-medium text-gray-800">
                      {product.name}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {numberFormat(stock)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          product.status
                            ? "bg-green-50 text-green-600"
                            : "bg-red-50 text-red-600"
                        }`}
                      >
                        {product.status ? "Active" : "Inactive"}
                      </span>
                    </td>
                  </tr>
                );
              })}

              {products.length === 0 && (
                <tr>
                  <td
                    colSpan={3}
                    className="px-5 py-8 text-center text-gray-400"
                  >
                    কোনো পণ্য পাওয়া যায়নি।
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900">অর্ডারের তালিকা</h2>

          <p className="mt-1 text-xs text-gray-500">সর্বশেষ ১০টি অর্ডার।</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">অর্ডার নম্বর</th>
                <th className="px-5 py-3.5 font-medium">Customer</th>
                <th className="px-5 py-3.5 font-medium">ফোন</th>
                <th className="px-5 py-3.5 font-medium">Status</th>
                <th className="px-5 py-3.5 text-right font-medium">মূল্য</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {orders.slice(0, 10).map((order) => (
                <tr key={order.id} className="hover:bg-gray-50/70">
                  <td className="px-5 py-4 font-semibold text-gray-800">
                    {order.orderNumber}
                  </td>

                  <td className="px-5 py-4 text-gray-600">
                    {order.customerName}
                  </td>

                  <td className="px-5 py-4 text-gray-600">
                    {order.customerPhone}
                  </td>

                  <td className="px-5 py-4">
                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold capitalize text-gray-600">
                      {order.orderStatus}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-right font-semibold text-gray-900">
                    {currency(Number(order.grandTotal || 0))}
                  </td>
                </tr>
              ))}

              {orders.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-8 text-center text-gray-400"
                  >
                    কোনো অর্ডার পাওয়া যায়নি।
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer */}
      <div className="flex flex-col justify-between gap-2 text-xs text-gray-400 sm:flex-row">
        <p>রিপোর্ট ও বিশ্লেষণ</p>
        <p>সরাসরি Database-এর তথ্য থেকে তৈরি।</p>
      </div>
    </div>
  );
}
