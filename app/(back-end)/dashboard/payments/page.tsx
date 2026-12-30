/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Eye,
  ShoppingBag,
  Clock,
  CheckCircle2,
  Truck,
  Package,
  MapPin,
  Phone,
  Mail,
  CalendarDays,
  CreditCard,
  X,
  ChevronDown,
  Filter,
  ArrowUpRight,
  RotateCcw,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import {
  fetchAllDashboardOrders,
  getOrderPaidAmount,
} from "@/lib/dashboard-orders";

type ShippingAddress = {
  name?: string;
  phone?: string;
  address?: string;
  area?: string;
  city?: string;
  postalCode?: string;
  district?: string;
  division?: string;
  upazila?: string;
};

type OrderItem = {
  id: string;
  productId: string;
  variantId: string;
  sellingUnitId: string;
  productName: string;
  sku: string;
  variantSnapshot: Record<string, unknown>;
  unitName: string;
  quantity: string;
  conversionFactor: string;
  baseQuantity: string;
  reservedQuantity: string;
  fulfilledQuantity: string;
  unitPrice: string;
  baseUnitCost: string;
  discount: string;
  allocatedOrderDiscount: string;
  taxAmount: string;
  totalPrice: string;
  totalCost: string;
  returnedQuantity: string;
};

type Payment = {
  id: string;
  paymentMethod: string;
  gatewayName: string | null;
  transactionId: string | null;
  idempotencyKey?: string;
  type: "payment" | "refund";
  amount: string;
  gatewayFee: string;
  status: string;
  paidAt: string | null;
  returnId?: string | null;
  parentPaymentId?: string | null;
};

type Shipment = {
  id: string;
  courierName?: string;
  trackingNumber?: string | null;
  consignmentId?: string | null;
  deliveryCharge?: string;
  codAmount?: string;
  status: string;
  shippedAt?: string | null;
  deliveredAt?: string | null;
};

type Order = {
  id: string;
  orderNumber: string;
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  shippingAddress: ShippingAddress;
  moderatorId: string | null;
  referenceCode: string | null;
  moderatorName: string | null;
  createdBy: string | null;
  confirmedBy: string | null;
  orderSource: string;
  subtotal: string;
  discount: string;
  deliveryCharge: string;
  taxAmount: string;
  grandTotal: string;
  paymentStatus: string;
  orderStatus: string;
  customerNote: string | null;
  internalNote: string | null;
  confirmedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  payments: Payment[];
  shipment: Shipment | null;
};

const money = (value: string | number | null | undefined) =>
  `৳${Number(value || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const dateFormat = (value?: string | null) => {
  if (!value) return "N/A";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "N/A";

  return date.toLocaleString("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const API_URL =https://api.vabnabari.comhttps://api.vabnabari.com
  process.env.NEXT_PUBLIC_API_URL ?? "https://api.vabnabari.com/api";

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
];

const PAYMENT_STATUSES = [
  "pending",
  "paid",
  "partially_paid",
  "failed",
  "refunded",
];

// badge = background, text, border | dot = dot color | row = table row left border
type StatusColor = { badge: string; dot: string; row: string };

const statusColors: Record<string, StatusColor> = {
  pending: {
    badge: "bg-amber-50 text-amber-700 border-amber-300",
    dot: "bg-amber-500",
    row: "border-l-amber-400",
  },
  confirmed: {
    badge: "bg-blue-50 text-blue-700 border-blue-300",
    dot: "bg-blue-500",
    row: "border-l-blue-400",
  },
  processing: {
    badge: "bg-violet-50 text-violet-700 border-violet-300",
    dot: "bg-violet-500",
    row: "border-l-violet-400",
  },
  shipped: {
    badge: "bg-cyan-50 text-cyan-700 border-cyan-300",
    dot: "bg-cyan-500",
    row: "border-l-cyan-400",
  },
  delivered: {
    badge: "bg-emerald-50 text-emerald-700 border-emerald-300",
    dot: "bg-emerald-500",
    row: "border-l-emerald-400",
  },
  cancelled: {
    badge: "bg-red-50 text-red-700 border-red-300",
    dot: "bg-red-500",
    row: "border-l-red-400",
  },
  returned: {
    badge: "bg-orange-50 text-orange-700 border-orange-300",
    dot: "bg-orange-500",
    row: "border-l-orange-400",
  },
  paid: {
    badge: "bg-emerald-50 text-emerald-700 border-emerald-300",
    dot: "bg-emerald-500",
    row: "border-l-emerald-400",
  },
  partially_paid: {
    badge: "bg-sky-50 text-sky-700 border-sky-300",
    dot: "bg-sky-500",
    row: "border-l-sky-400",
  },
  failed: {
    badge: "bg-rose-50 text-rose-700 border-rose-300",
    dot: "bg-rose-500",
    row: "border-l-rose-400",
  },
  refunded: {
    badge: "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-300",
    dot: "bg-fuchsia-500",
    row: "border-l-fuchsia-400",
  },
};

const fallbackColor: StatusColor = {
  badge: "bg-gray-50 text-gray-600 border-gray-200",
  dot: "bg-gray-400",
  row: "border-l-gray-200",
};

const getStatusColor = (value?: string | null) =>
  statusColors[(value || "").toLowerCase()] || fallbackColor;

const formatStatus = (value: string) => value.replaceAll("_", " ");

function StatusBadge({ value }: { value?: string | null }) {
  const status = value || "unknown";
  const color = getStatusColor(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${color.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${color.dot}`} />
      {formatStatus(status)}
    </span>
  );
}

function StatusSelect({
  label,
  value,
  options,
  saving,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  saving: boolean;
  onChange: (value: string) => void;
}) {
  const color = getStatusColor(value);

  return (
    <div className="space-y-1">
      <div className="relative inline-block">
        <span
          className={`pointer-events-none absolute left-3 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full ${color.dot} ${
            saving ? "animate-pulse" : ""
          }`}
        />

        <select
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={saving}
          className={`h-9 min-w-36 cursor-pointer appearance-none rounded-full border pl-7 pr-8 text-xs font-semibold capitalize outline-none transition hover:shadow-sm focus:ring-2 focus:ring-[#D64E3D]/20 disabled:cursor-wait disabled:opacity-50 ${color.badge}`}
        >
          {options.map((status) => (
            <option
              key={status}
              value={status}
              className="bg-white text-gray-700"
            >
              {formatStatus(status)}
            </option>
          ))}
        </select>

        <ChevronDown
          size={14}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 opacity-60"
        />
      </div>

      {saving && <p className="text-[10px] text-gray-400">Saving...</p>}
    </div>
  );
}

function getVariant(item: OrderItem) {
  const variant = item.variantSnapshot || {};

  return Object.entries(variant)
    .filter(([key, value]) => {
      return (
        value !== null && value !== undefined && !["id", "sku"].includes(key)
      );
    })
    .map(([key, value]) => `${key}: ${String(value)}`)
    .join(" • ");
}

function normalizeOrder(order: any): Order {
  const items = order.orderItemByOrderId || order.items || [];
  const payments = order.paymentByOrderId || order.payments || [];
  const shipment = order.shipmentByOrderId || order.shipment || null;

  return {
    ...order,
    items: items.map((item: any) => ({
      ...item,
      variantSnapshot: item.variantSnapshot || {},
    })),
    payments: payments.map((payment: any) => {
      const type = payment.type || "payment";
      const isPaidOrderPayment =
        type === "payment" && order.paymentStatus === "paid";

      return {
        ...payment,
        type,
        status: isPaidOrderPayment ? "paid" : payment.status,
        paidAt:
          isPaidOrderPayment && !payment.paidAt
            ? order.updatedAt || order.createdAt
            : payment.paidAt,
      };
    }),
    shipment,
    shippingAddress: order.shippingAddress || {},
    customerName: order.customerName || "Guest Customer",
    customerPhone: order.customerPhone || "N/A",
    customerEmail: order.customerEmail || null,
    referenceCode:
      order.referenceCode ??
      order.reference_code ??
      order.referralCode ??
      order.referral_code ??
      null,
    moderatorName:
      order.moderatorName ??
      order.moderator?.name ??
      order.moderatorByModeratorId?.name ??
      order.moderatorById?.name ??
      null,
    grandTotal:
      order.grandTotal ??
      Number(order.subtotal || 0) -
        Number(order.discount || 0) +
        Number(order.deliveryCharge || 0) +
        Number(order.taxAmount || 0),
  };
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [updatingFields, setUpdatingFields] = useState<Record<string, boolean>>(
    {},
  );

  const updateOrderField = async (
    orderId: string,
    field: "orderStatus" | "paymentStatus",
    value: string,
  ) => {
    const order = orders.find((item) => item.id === orderId);

    if (!order || order[field] === value) return;

    const updateKey = `${orderId}-${field}`;

    const updateData: Record<string, string> = {
      [field]: value,
    };

    if (field === "paymentStatus" && value === "paid") {
      updateData.orderStatus = "confirmed";
    }

    try {
      setUpdatingFields((current) => ({
        ...current,
        [updateKey]: true,
      }));

      const res = await fetch(`${API_URL}/orders/${orderId}`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updateData),
      });

      const result = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(result?.message || "Status update failed.");
      }

      await getData();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Status update failed.");
    } finally {
      setUpdatingFields((current) => ({
        ...current,
        [updateKey]: false,
      }));
    }
  };

  const getData = async () => {
    try {
      setError("");
      setRefreshing(true);

      const data = await fetchAllDashboardOrders(API_URL);

      const formattedOrders = data.map(normalizeOrder);

      setOrders(formattedOrders);

      setSelectedOrder((current) => {
        if (!current) return null;

        return (
          formattedOrders.find((order: Order) => order.id === current.id) ||
          null
        );
      });
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    getData();
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const keyword = search.toLowerCase();

      const matchesSearch =
        order.orderNumber?.toLowerCase().includes(keyword) ||
        order.customerName?.toLowerCase().includes(keyword) ||
        order.customerPhone?.includes(keyword);

      const matchesStatus =
        statusFilter === "all" || order.orderStatus === statusFilter;

      const matchesPayment =
        paymentFilter === "all" || order.paymentStatus === paymentFilter;

      return matchesSearch && matchesStatus && matchesPayment;
    });
  }, [orders, search, statusFilter, paymentFilter]);

  const stats = useMemo(() => {
    return {
      total: orders.length,
      pending: orders.filter((order) => order.orderStatus === "pending").length,
      delivered: orders.filter((order) => order.orderStatus === "delivered")
        .length,
      revenue: orders.reduce(
        (sum, order) => sum + getOrderPaidAmount(order),
        0,
      ),
    };
  }, [orders]);

  const statCards = [
    {
      label: "Total Orders",
      value: stats.total,
      icon: ShoppingBag,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "Pending Orders",
      value: stats.pending,
      icon: Clock,
      color: "bg-amber-50 text-amber-600",
    },
    {
      label: "Delivered Orders",
      value: stats.delivered,
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Paid Revenue",
      value: money(stats.revenue),
      icon: ArrowUpRight,
      color: "bg-red-50 text-[#D64E3D]",
    },
  ];

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setPaymentFilter("all");
  };

  const address = selectedOrder?.shippingAddress;

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage and track all customer orders.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-600">
            <ShoppingBag size={17} />
            <span>{orders.length} orders</span>
          </div>

          <button
            onClick={getData}
            disabled={refreshing}
            className="flex h-10 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-xl border border-gray-200 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{stat.label}</p>

                <div className={`rounded-lg p-2.5 ${stat.color}`}>
                  <Icon size={19} />
                </div>
              </div>

              <h2 className="mt-3 text-2xl font-bold text-gray-900">
                {stat.value}
              </h2>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order number, customer or phone..."
              className="h-11 w-full rounded-lg border border-gray-200 pl-10 pr-4 text-sm outline-none transition focus:border-[#D64E3D] focus:ring-2 focus:ring-[#D64E3D]/10"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Filter
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-11 w-full appearance-none rounded-lg border border-gray-200 bg-white pl-9 pr-9 text-sm outline-none focus:border-[#D64E3D] sm:w-44"
              >
                <option value="all">All order status</option>
                {ORDER_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </option>
                ))}
              </select>

              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
            </div>

            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="h-11 rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none focus:border-[#D64E3D] sm:w-40"
            >
              <option value="all">All payments</option>
              {PAYMENT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() +
                    formatStatus(status).slice(1)}
                </option>
              ))}
            </select>

            <button
              onClick={resetFilters}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 text-sm text-gray-600 hover:bg-gray-50"
            >
              <RotateCcw size={15} />
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Status Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {["all", ...ORDER_STATUSES].map((status) => {
          const active = statusFilter === status;
          const count =
            status === "all"
              ? orders.length
              : orders.filter((order) => order.orderStatus === status).length;
          const color = getStatusColor(status);

          return (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold capitalize transition ${
                active
                  ? status === "all"
                    ? "border-[#D64E3D] bg-[#D64E3D] text-white"
                    : `${color.badge} shadow-sm`
                  : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
              }`}
            >
              {status !== "all" && (
                <span className={`h-2 w-2 rounded-full ${color.dot}`} />
              )}
              {status}
              <span className="rounded-full bg-black/5 px-1.5 py-0.5 text-[10px]">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <h3 className="font-semibold text-gray-900">All Orders</h3>
            <p className="mt-1 text-xs text-gray-500">
              Showing {filteredOrders.length} of {orders.length} orders
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <RefreshCw size={28} className="animate-spin text-[#D64E3D]" />
            <p className="mt-3 text-sm text-gray-500">Loading orders...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-16">
            <AlertCircle size={35} className="text-red-400" />
            <p className="mt-3 font-medium text-gray-800">{error}</p>
            <button
              onClick={getData}
              className="mt-4 rounded-lg bg-[#D64E3D] px-4 py-2 text-sm text-white"
            >
              Try Again
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left">
              <thead className="bg-gray-50">
                <tr className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Reference Code</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Total</th>
                  <th className="px-5 py-4">Payment</th>
                  <th className="px-5 py-4">Order Status</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="transition hover:bg-gray-50/70">
                    <td
                      className={`border-l-4 px-5 py-4 ${getStatusColor(order.orderStatus).row}`}
                    >
                      <p className="font-semibold text-[#D64E3D]">
                        {order.orderNumber}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        {order.items.length} item(s)
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex rounded-md bg-gray-50 px-2.5 py-1 text-xs font-semibold text-gray-700">
                        {order.referenceCode || "N/A"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-gray-800">
                        {order.customerName}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {order.customerPhone}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm text-gray-600">
                      {dateFormat(order.createdAt)}
                    </td>

                    <td className="px-5 py-4 text-sm font-semibold text-gray-900">
                      {money(order.grandTotal)}
                    </td>

                    <td className="px-5 py-4">
                      <StatusSelect
                        label="Payment status"
                        value={order.paymentStatus || "pending"}
                        options={PAYMENT_STATUSES}
                        saving={!!updatingFields[`${order.id}-paymentStatus`]}
                        onChange={(value) =>
                          updateOrderField(order.id, "paymentStatus", value)
                        }
                      />
                    </td>

                    <td className="px-5 py-4">
                      <StatusSelect
                        label="Order status"
                        value={order.orderStatus || "pending"}
                        options={ORDER_STATUSES}
                        saving={!!updatingFields[`${order.id}-orderStatus`]}
                        onChange={(value) =>
                          updateOrderField(order.id, "orderStatus", value)
                        }
                      />
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 transition hover:border-[#D64E3D] hover:bg-[#FFF5F2] hover:text-[#D64E3D]"
                      >
                        <Eye size={15} />
                        Details
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-5 py-16 text-center">
                      <Package className="mx-auto text-gray-300" size={35} />
                      <p className="mt-3 font-medium text-gray-700">
                        No orders found
                      </p>
                      <p className="mt-1 text-sm text-gray-400">
                        Try changing your search or filters.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-6">
              <div>
                <p className="text-xs text-gray-500">Order Details</p>
                <h2 className="mt-1 text-lg font-bold text-gray-900">
                  {selectedOrder.orderNumber}
                </h2>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="overflow-y-auto p-5 sm:p-6">
              {/* Status and Date */}
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge value={selectedOrder.orderStatus} />
                  <StatusBadge value={selectedOrder.paymentStatus} />
                </div>

                <p className="flex items-center gap-2 text-xs text-gray-500">
                  <CalendarDays size={15} />
                  {dateFormat(selectedOrder.createdAt)}
                </p>
              </div>

              {/* Customer and Address */}
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-gray-200 p-4">
                  <h3 className="mb-4 flex items-center gap-2 font-semibold text-gray-900">
                    <Phone size={17} className="text-[#D64E3D]" />
                    Customer Information
                  </h3>

                  <p className="font-medium text-gray-800">
                    {selectedOrder.customerName}
                  </p>

                  <p className="mt-2 flex items-center gap-2 text-sm text-gray-600">
                    <Phone size={14} />
                    {selectedOrder.customerPhone}
                  </p>

                  {selectedOrder.customerEmail && (
                    <p className="mt-2 flex items-center gap-2 break-all text-sm text-gray-600">
                      <Mail size={14} />
                      {selectedOrder.customerEmail}
                    </p>
                  )}

                  <div className="mt-4 border-t border-gray-100 pt-3">
                    <p className="text-xs text-gray-400">Order Source</p>
                    <p className="mt-1 text-sm font-medium capitalize text-gray-700">
                      {selectedOrder.orderSource}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 p-4">
                  <h3 className="mb-4 flex items-center gap-2 font-semibold text-gray-900">
                    <MapPin size={17} className="text-[#D64E3D]" />
                    Shipping Address
                  </h3>

                  {address?.name && (
                    <p className="font-medium text-gray-800">{address.name}</p>
                  )}

                  <p className="text-sm leading-7 text-gray-600">
                    {[
                      address?.address,
                      address?.area,
                      address?.upazila,
                      address?.district,
                      address?.city,
                      address?.division,
                      address?.postalCode,
                    ]
                      .filter(Boolean)
                      .join(", ") || "Address not available"}
                  </p>

                  <p className="mt-2 text-sm text-gray-500">
                    {address?.phone || selectedOrder.customerPhone}
                  </p>
                </div>
              </div>

              {/* Order Items */}
              <div className="mt-6">
                <h3 className="mb-3 flex items-center gap-2 font-semibold text-gray-900">
                  <Package size={17} className="text-[#D64E3D]" />
                  Order Items ({selectedOrder.items.length})
                </h3>

                <div className="overflow-x-auto rounded-xl border border-gray-200">
                  <table className="w-full min-w-[620px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs text-gray-500">
                      <tr>
                        <th className="px-4 py-3">Product</th>
                        <th className="px-4 py-3">SKU</th>
                        <th className="px-4 py-3">Quantity</th>
                        <th className="px-4 py-3">Unit Price</th>
                        <th className="px-4 py-3 text-right">Total</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                      {selectedOrder.items.map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-3">
                            <p className="font-medium text-gray-800">
                              {item.productName}
                            </p>

                            <p className="mt-1 text-xs text-gray-400">
                              {item.unitName}
                            </p>

                            {getVariant(item) && (
                              <p className="mt-1 text-xs text-gray-500">
                                {getVariant(item)}
                              </p>
                            )}
                          </td>

                          <td className="px-4 py-3 text-gray-500">
                            {item.sku}
                          </td>

                          <td className="px-4 py-3 text-gray-600">
                            {Number(item.quantity)} {item.unitName}
                          </td>

                          <td className="px-4 py-3 text-gray-600">
                            {money(item.unitPrice)}
                          </td>

                          <td className="px-4 py-3 text-right font-semibold text-gray-800">
                            {money(item.totalPrice)}
                          </td>
                        </tr>
                      ))}

                      {selectedOrder.items.length === 0 && (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-4 py-8 text-center text-gray-400"
                          >
                            No order items available.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Summary */}
              <div className="mt-5 flex justify-end">
                <div className="w-full space-y-2 rounded-xl bg-gray-50 p-4 sm:max-w-sm">
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Subtotal</span>
                    <span>{money(selectedOrder.subtotal)}</span>
                  </div>

                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Discount</span>
                    <span>- {money(selectedOrder.discount)}</span>
                  </div>

                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Delivery Charge</span>
                    <span>{money(selectedOrder.deliveryCharge)}</span>
                  </div>

                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Tax</span>
                    <span>{money(selectedOrder.taxAmount)}</span>
                  </div>

                  <div className="border-t border-gray-200 pt-3">
                    <div className="flex justify-between font-bold text-gray-900">
                      <span>Grand Total</span>
                      <span className="text-[#D64E3D]">
                        {money(selectedOrder.grandTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Payments */}
              <div className="mt-6">
                <h3 className="mb-3 flex items-center gap-2 font-semibold text-gray-900">
                  <CreditCard size={17} className="text-[#D64E3D]" />
                  Payments ({selectedOrder.payments.length})
                </h3>

                {selectedOrder.payments.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-gray-300 p-4 text-sm text-gray-500">
                    No payment records available.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {selectedOrder.payments.map((payment) => (
                      <div
                        key={payment.id}
                        className="rounded-xl border border-gray-200 p-4"
                      >
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-medium capitalize text-gray-800">
                                {payment.paymentMethod}
                              </p>
                              <StatusBadge value={payment.status} />
                              <span className="rounded-full bg-gray-100 px-2 py-1 text-xs capitalize text-gray-600">
                                {payment.type}
                              </span>
                            </div>

                            {payment.gatewayName && (
                              <p className="mt-2 text-xs text-gray-500">
                                Gateway: {payment.gatewayName}
                              </p>
                            )}

                            <p className="mt-1 text-xs text-gray-500">
                              Transaction ID: {payment.transactionId || "N/A"}
                            </p>

                            <p className="mt-1 text-xs text-gray-400">
                              Paid At: {dateFormat(payment.paidAt)}
                            </p>
                          </div>

                          <div className="sm:text-right">
                            <p className="text-lg font-bold text-gray-900">
                              {money(payment.amount)}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              Gateway Fee: {money(payment.gatewayFee)}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Shipment */}
              <div className="mt-6">
                <h3 className="mb-3 flex items-center gap-2 font-semibold text-gray-900">
                  <Truck size={17} className="text-[#D64E3D]" />
                  Shipment
                </h3>

                {selectedOrder.shipment ? (
                  <div className="rounded-xl border border-gray-200 p-4">
                    <div className="flex flex-wrap justify-between gap-3">
                      <div>
                        <p className="font-medium text-gray-800">
                          {selectedOrder.shipment.courierName || "Courier"}
                        </p>

                        <p className="mt-2 text-xs text-gray-500">
                          Tracking:{" "}
                          {selectedOrder.shipment.trackingNumber || "N/A"}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          Consignment:{" "}
                          {selectedOrder.shipment.consignmentId || "N/A"}
                        </p>
                      </div>

                      <StatusBadge value={selectedOrder.shipment.status} />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 border-t border-gray-100 pt-3 text-sm">
                      <div>
                        <p className="text-xs text-gray-400">COD Amount</p>
                        <p className="mt-1 font-medium text-gray-800">
                          {money(selectedOrder.shipment.codAmount)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-400">Delivery Charge</p>
                        <p className="mt-1 font-medium text-gray-800">
                          {money(selectedOrder.shipment.deliveryCharge)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs text-gray-400">Shipped At</p>
                        <p className="mt-1 text-gray-700">
                          {dateFormat(selectedOrder.shipment.shippedAt)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-400">Delivered At</p>
                        <p className="mt-1 text-gray-700">
                          {dateFormat(selectedOrder.shipment.deliveredAt)}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-gray-300 p-4 text-sm text-gray-500">
                    No shipment has been created for this order.
                  </p>
                )}
              </div>

              {/* Order Timeline */}
              <div className="mt-6">
                <h3 className="mb-3 font-semibold text-gray-900">
                  Order Timeline
                </h3>

                <div className="space-y-4 rounded-xl border border-gray-200 p-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-1 h-2.5 w-2.5 rounded-full bg-blue-500" />
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        Order Created
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {dateFormat(selectedOrder.createdAt)}
                      </p>
                    </div>
                  </div>

                  {selectedOrder.confirmedAt && (
                    <div className="flex items-start gap-3">
                      <div className="mt-1 h-2.5 w-2.5 rounded-full bg-blue-500" />
                      <div>
                        <p className="text-sm font-medium text-gray-800">
                          Order Confirmed
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {dateFormat(selectedOrder.confirmedAt)}
                        </p>
                      </div>
                    </div>
                  )}

                  {selectedOrder.deliveredAt && (
                    <div className="flex items-start gap-3">
                      <div className="mt-1 h-2.5 w-2.5 rounded-full bg-emerald-500" />
                      <div>
                        <p className="text-sm font-medium text-gray-800">
                          Order Delivered
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {dateFormat(selectedOrder.deliveredAt)}
                        </p>
                      </div>
                    </div>
                  )}

                  {selectedOrder.cancelledAt && (
                    <div className="flex items-start gap-3">
                      <div className="mt-1 h-2.5 w-2.5 rounded-full bg-red-500" />
                      <div>
                        <p className="text-sm font-medium text-gray-800">
                          Order Cancelled
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {dateFormat(selectedOrder.cancelledAt)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Notes */}
              {(selectedOrder.customerNote || selectedOrder.internalNote) && (
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {selectedOrder.customerNote && (
                    <div className="rounded-xl bg-amber-50 p-4">
                      <p className="text-xs font-semibold text-amber-800">
                        Customer Note
                      </p>
                      <p className="mt-2 text-sm text-amber-900">
                        {selectedOrder.customerNote}
                      </p>
                    </div>
                  )}

                  {selectedOrder.internalNote && (
                    <div className="rounded-xl bg-blue-50 p-4">
                      <p className="text-xs font-semibold text-blue-800">
                        Internal Note
                      </p>
                      <p className="mt-2 text-sm text-blue-900">
                        {selectedOrder.internalNote}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Additional Information */}
              <div className="mt-6 rounded-xl border border-gray-200 p-4">
                <h3 className="mb-3 font-semibold text-gray-900">
                  Additional Information
                </h3>

                <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-gray-400">Order ID</p>
                    <p className="mt-1 font-medium text-gray-700">
                      {selectedOrder.id}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">Customer ID</p>
                    <p className="mt-1 font-medium text-gray-700">
                      {selectedOrder.customerId || "Guest"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">Created By</p>
                    <p className="mt-1 font-medium text-gray-700">
                      {selectedOrder.createdBy || "N/A"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">Confirmed By</p>
                    <p className="mt-1 font-medium text-gray-700">
                      {selectedOrder.confirmedBy || "N/A"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">Reference Code</p>
                    <p className="mt-1 font-medium text-gray-700">
                      {selectedOrder.referenceCode || "N/A"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">Moderator Name</p>
                    <p className="mt-1 font-medium text-gray-700">
                      {selectedOrder.moderatorName || "N/A"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">Last Updated</p>
                    <p className="mt-1 font-medium text-gray-700">
                      {dateFormat(selectedOrder.updatedAt)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex justify-end border-t border-gray-100 px-5 py-4">
              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg bg-[#D64E3D] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#bd4032]"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
