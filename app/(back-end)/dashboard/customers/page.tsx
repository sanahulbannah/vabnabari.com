
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Users,
  ShoppingBag,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  Mail,
  Phone,
  CalendarDays,
  Download,
} from "lucide-react";
import {
  fetchAllDashboardOrders,
  getOrderPaidAmount,
} from "@/lib/dashboard-orders";

type Order = {
  id: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  grandTotal: string | number;
  createdAt: string;
  paymentStatus: string;
  paymentByOrderId: {
    amount: string | number;
    status: string;
    type: string;
  }[];
};

type Customer = {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  orderCount: number;
  totalSpent: number;
  createdAt: string;
  lastOrderAt: string;
};

const money = (amount: number) =>
  `৳${amount.toLocaleString("en-IN")}`;

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "https://api.vabnabari.com/api";

const dateFormat = (date: string | null) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] =
    useState<Customer | null>(null);
  const [page, setPage] = useState(1);

  const pageSize = 6;

  useEffect(() => {
    const getCustomers = async () => {
      try {
        setLoading(true);
        setError("");

        const allOrders = await fetchAllDashboardOrders<Order>(API_URL);

        const customerList: Customer[] = [];

        allOrders.forEach((order) => {
          const phone = order.customerPhone;

          if (!phone) return;

          const existingCustomer = customerList.find(
            (customer) => customer.phone === phone
          );

          const paidAmount = getOrderPaidAmount(order);

          if (existingCustomer) {
            existingCustomer.orderCount += 1;
            existingCustomer.totalSpent += paidAmount;

            if (
              new Date(order.createdAt) >
              new Date(existingCustomer.lastOrderAt)
            ) {
              existingCustomer.lastOrderAt = order.createdAt;
            }

            if (
              new Date(order.createdAt) <
              new Date(existingCustomer.createdAt)
            ) {
              existingCustomer.createdAt = order.createdAt;
            }

            if (!existingCustomer.email && order.customerEmail) {
              existingCustomer.email = order.customerEmail;
            }
          } else {
            customerList.push({
              id: phone,
              name: order.customerName,
              email: order.customerEmail,
              phone,
              orderCount: 1,
              totalSpent: paidAmount,
              createdAt: order.createdAt,
              lastOrderAt: order.createdAt,
            });
          }
        });

        setCustomers(customerList);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Customers load failed."
        );
      } finally {
        setLoading(false);
      }
    };

    getCustomers();
  }, []);

  const totalOrders = customers.reduce(
    (sum, customer) => sum + customer.orderCount,
    0
  );

  const totalSpent = customers.reduce(
    (sum, customer) => sum + customer.totalSpent,
    0
  );

  const filteredCustomers = useMemo(() => {
    return customers.filter((customer) => {
      return (
        customer.name.toLowerCase().includes(search.toLowerCase()) ||
        customer.phone.includes(search) ||
        (customer.email || "")
          .toLowerCase()
          .includes(search.toLowerCase())
      );
    });
  }, [customers, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCustomers.length / pageSize)
  );

  const paginatedCustomers = filteredCustomers.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const exportCustomers = () => {
    const headers = [
      "Name",
      "Email",
      "Phone",
      "Orders",
      "Total Paid",
      "Joined",
      "Last Order",
    ];

    const rows = filteredCustomers.map((customer) => [
      customer.name,
      customer.email || "",
      customer.phone,
      customer.orderCount,
      customer.totalSpent,
      customer.createdAt,
      customer.lastOrderAt,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "customers.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FB] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-1 flex items-center gap-2 text-sm text-gray-400">
              <span>Dashboard</span>
              <span>/</span>
              <span className="text-[#D64E3D]">Customers</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              Customers
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              আপনার সকল customer এবং তাদের order activity দেখুন।
            </p>
          </div>

          <button
            onClick={exportCustomers}
            disabled={customers.length === 0}
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <Download size={17} />
            Export Customers
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <SummaryCard
            title="Total Customers"
            value={customers.length.toLocaleString()}
            subtitle="Unique customers"
            icon={<Users size={21} />}
            iconBg="bg-[#FFF0ED]"
            iconColor="text-[#D64E3D]"
          />

          <SummaryCard
            title="Total Orders"
            value={totalOrders.toLocaleString()}
            subtitle="Orders from all customers"
            icon={<ShoppingBag size={21} />}
            iconBg="bg-blue-50"
            iconColor="text-blue-600"
          />

          <SummaryCard
            title="Total Paid"
            value={money(totalSpent)}
            subtitle="Successfully paid amount"
            icon={<ShoppingBag size={21} />}
            iconBg="bg-emerald-50"
            iconColor="text-emerald-600"
          />
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div>
              <h2 className="text-base font-bold text-gray-900">
                All Customers
              </h2>

              <p className="mt-1 text-xs text-gray-500">
                মোট {filteredCustomers.length} জন customer পাওয়া গেছে
              </p>
            </div>

            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Name, phone অথবা email..."
                className="h-11 w-full rounded-xl border border-gray-200 bg-white pl-10 pr-4 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#D64E3D] focus:ring-2 focus:ring-[#D64E3D]/10 sm:w-[280px]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/70">
                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Customer
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Contact
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Orders
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Total Paid
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Joined
                  </th>

                  <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Last Order
                  </th>

                  <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wider text-gray-500">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center">
                      <p className="text-sm text-gray-500">
                        Loading customers...
                      </p>
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center">
                      <p className="text-sm font-medium text-red-500">
                        {error}
                      </p>
                    </td>
                  </tr>
                ) : (
                  <>
                    {paginatedCustomers.map((customer) => (
                      <tr
                        key={customer.id}
                        className="transition hover:bg-gray-50/70"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFF0ED] text-sm font-bold text-[#D64E3D]">
                              {getInitials(customer.name)}
                            </div>

                            <div>
                              <p className="text-sm font-semibold text-gray-900">
                                {customer.name}
                              </p>

                              <p className="mt-0.5 text-xs text-gray-400">
                                {customer.phone}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-sm text-gray-700">
                            {customer.phone}
                          </p>

                          <p className="mt-1 text-xs text-gray-400">
                            {customer.email || "No email"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span className="text-sm font-semibold text-gray-800">
                            {customer.orderCount}
                          </span>

                          <p className="mt-0.5 text-xs text-gray-400">
                            orders
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span className="text-sm font-semibold text-gray-900">
                            {money(customer.totalSpent)}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-600">
                          {dateFormat(customer.createdAt)}
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-600">
                          {dateFormat(customer.lastOrderAt)}
                        </td>

                        <td className="px-5 py-4 text-right">
                          <button
                            onClick={() => setSelectedCustomer(customer)}
                            className="inline-flex h-9 items-center gap-2 rounded-lg border border-gray-200 px-3 text-sm font-medium text-gray-600 transition hover:bg-gray-50 hover:text-gray-900"
                          >
                            <Eye size={15} />
                            View
                          </button>
                        </td>
                      </tr>
                    ))}

                    {paginatedCustomers.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-5 py-16 text-center">
                          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                            <Users size={25} />
                          </div>

                          <p className="mt-3 text-sm font-semibold text-gray-800">
                            No customers found
                          </p>

                          <p className="mt-1 text-xs text-gray-400">
                            অন্য search দিয়ে চেষ্টা করুন।
                          </p>
                        </td>
                      </tr>
                    )}
                  </>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row">
            <p className="text-xs text-gray-500">
              Showing{" "}
              <span className="font-semibold text-gray-800">
                {filteredCustomers.length === 0
                  ? 0
                  : (page - 1) * pageSize + 1}
                -
                {Math.min(page * pageSize, filteredCustomers.length)}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-gray-800">
                {filteredCustomers.length}
              </span>{" "}
              customers
            </p>

            <div className="flex items-center gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={17} />
              </button>

              <span className="flex h-9 min-w-9 items-center justify-center rounded-lg bg-[#D64E3D] px-3 text-sm font-semibold text-white">
                {page}
              </span>

              <span className="text-xs text-gray-400">
                of {totalPages}
              </span>

              <button
                disabled={page >= totalPages}
                onClick={() =>
                  setPage((p) => Math.min(totalPages, p + 1))
                }
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
          onClick={() => setSelectedCustomer(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
              <h3 className="font-bold text-gray-900">
                Customer Details
              </h3>

              <button
                onClick={() => setSelectedCustomer(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FFF0ED] text-xl font-bold text-[#D64E3D]">
                  {getInitials(selectedCustomer.name)}
                </div>

                <div>
                  <h4 className="text-lg font-bold text-gray-900">
                    {selectedCustomer.name}
                  </h4>

                  <p className="mt-1 text-sm text-gray-400">
                    {selectedCustomer.phone}
                  </p>
                </div>
              </div>

              <div className="my-6 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">
                    Total Orders
                  </p>

                  <p className="mt-1 text-xl font-bold text-gray-900">
                    {selectedCustomer.orderCount}
                  </p>
                </div>

                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-500">
                    Total Paid
                  </p>

                  <p className="mt-1 text-xl font-bold text-gray-900">
                    {money(selectedCustomer.totalSpent)}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <DetailRow
                  icon={<Phone size={17} />}
                  label="Phone Number"
                  value={selectedCustomer.phone}
                />

                <DetailRow
                  icon={<Mail size={17} />}
                  label="Email Address"
                  value={selectedCustomer.email || "Not provided"}
                />

                <DetailRow
                  icon={<CalendarDays size={17} />}
                  label="Registration Date"
                  value={dateFormat(selectedCustomer.createdAt)}
                />

                <DetailRow
                  icon={<ShoppingBag size={17} />}
                  label="Last Order"
                  value={dateFormat(selectedCustomer.lastOrderAt)}
                />
              </div>

              <button
                onClick={() => setSelectedCustomer(null)}
                className="mt-6 h-11 w-full rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  title,
  value,
  subtitle,
  icon,
  iconBg,
  iconColor,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-500">
          {title}
        </p>

        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconBg} ${iconColor}`}
        >
          {icon}
        </div>
      </div>

      <p className="mt-4 text-2xl font-bold tracking-tight text-gray-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-gray-400">
        {subtitle}
      </p>
    </div>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-2.5 text-gray-400">
        {icon}
        <span className="text-sm">{label}</span>
      </div>

      <span className="text-right text-sm font-medium text-gray-800">
        {value}
      </span>
    </div>
  );
}
