"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Eye,
  ShoppingBag,
  Clock,
  CheckCircle2,
  ArrowUpRight,
  Package,
  MapPin,
  Phone,
  Mail,
  CalendarDays,
  CreditCard,
  X,
  ChevronDown,
  Filter,
  RotateCcw,
  Truck,
  Loader2,
  AlertCircle,
} from "lucide-react";

type ShippingAddress = {
  name?: string;
  phone?: string;
  address: string;
  area?: string;
  city?: string;
  district?: string;
  division?: string;
  upazila?: string;
  postalCode?: string;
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
  type: "payment" | "refund";
  amount: string;
  gatewayFee: string;
  status: string;
  paidAt: string | null;
};

type Shipment = {
  id: string;
  courierName?: string;
  trackingNumber: string | null;
  consignmentId?: string | null;
  deliveryCharge: string;
  codAmount: string;
  status: string;
  shippedAt?: string | null;
  deliveredAt?: string | null;
};

type DemoOrder = {
  id: string;
  orderNumber: string;
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  shippingAddress: ShippingAddress;
  moderatorId: string | null;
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

const normalizeOrder = (order: any): DemoOrder => ({
  ...order,
  items: order.orderItemByOrderId || [],
  payments: order.paymentByOrderId || [],
  shipment: order.shipmentByOrderId || null,
  shippingAddress: order.shippingAddress || {},
});

const money = (value: string | number) =>
  `৳${Number(value || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const dateFormat = (value?: string | null) => {
  if (!value) return "N/A";

  return new Date(value).toLocaleString("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const statusStyle: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  confirmed: "bg-blue-50 text-blue-700 border-blue-200",
  processing: "bg-violet-50 text-violet-700 border-violet-200",
  shipped: "bg-indigo-50 text-indigo-700 border-indigo-200",
  delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
  paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
  refunded: "bg-violet-50 text-violet-700 border-violet-200",
  failed: "bg-red-50 text-red-700 border-red-200",
};

function StatusBadge({ value }: { value: string }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${
        statusStyle[value?.toLowerCase()] ||
        "border-gray-200 bg-gray-50 text-gray-600"
      }`}
    >
      {value?.replaceAll("_", " ") || "N/A"}
    </span>
  );
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<DemoOrder[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<DemoOrder | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const getData = async () => {
      try {
        setLoading(true);
        setError("");

        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api"}/orders`,
          {https://api.vabnabari.comhttps://api.vhttps://api.vabnabari.com.com.com.com.com.com.com.com.com.com
            method: "GET",
            credentials: "include",
            headers: {
              "Content-Type": "application/json",
            },
            signal: controller.signal,
          },
        );

        if (!res.ok) {
          throw new Error("Failed to fetch orders");
        }

        const result = await res.json();

        if (!Array.isArray(result.data)) {
          throw new Error("Invalid orders response");
        }

        const formattedOrders = result.data.map(normalizeOrder);

        setOrders(formattedOrders);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        console.error(err);
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    getData();

    return () => controller.abort();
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
      revenue: orders
        .filter((order) => order.paymentStatus === "paid")
        .reduce((sum, order) => sum + Number(order.grandTotal || 0), 0),
    };
  }, [orders]);

  const updateOrderStatus = (id: string, value: string) => {
    const updatedAt = new Date().toISOString();

    setOrders((current) =>
      current.map((order) =>
        order.id === id
          ? {
              ...order,
              orderStatus: value,
              confirmedAt:
                value === "confirmed" ? updatedAt : order.confirmedAt,
              deliveredAt:
                value === "delivered" ? updatedAt : order.deliveredAt,
              cancelledAt:
                value === "cancelled" ? updatedAt : order.cancelledAt,
              updatedAt,
            }
          : order,
      ),
    );

    setSelectedOrder((current) =>
      current?.id === id
        ? {
            ...current,
            orderStatus: value,
            updatedAt,
          }
        : current,
    );
  };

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

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage and track all customer orders.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-600">
          <ShoppingBag size={17} />
          <span>{orders.length} orders</span>
        </div>
      </div>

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

                {[
                  "pending",
                  "confirmed",
                  "processing",
                  "shipped",
                  "delivered",
                  "cancelled",
                ].map((status) => (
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
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>

            <button
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setPaymentFilter("all");
              }}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 text-sm text-gray-600 hover:bg-gray-50"
            >
              <RotateCcw size={15} />
              Reset
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <h3 className="font-semibold text-gray-900">All Orders</h3>

            <p className="mt-1 text-xs text-gray-500">
              Showing {filteredOrders.length} of {orders.length} orders
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left">
            <thead className="bg-gray-50">
              <tr className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                <th className="px-5 py-4">Order</th>
                <th className="px-5 py-4">Customer</th>
                <th className="px-5 py-4">Date</th>
                <th className="px-5 py-4">Total</th>
                <th className="px-5 py-4">Payment</th>
                <th className="px-5 py-4">Order Status</th>
                <th className="px-5 py-4 text-right">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center">
                    <Loader2
                      className="mx-auto animate-spin text-[#D64E3D]"
                      size={32}
                    />
                    <p className="mt-3 text-sm text-gray-500">
                      Loading orders...
                    </p>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center">
                    <AlertCircle className="mx-auto text-red-400" size={32} />
                    <p className="mt-3 font-medium text-gray-700">{error}</p>
                  </td>
                </tr>
              ) : (
                <>
                  {filteredOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="transition hover:bg-gray-50/70"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#D64E3D]">
                          {order.orderNumber}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          {order.items.length} item(s)
                        </p>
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
                        <StatusBadge value={order.paymentStatus} />
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge value={order.orderStatus} />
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
                      <td colSpan={7} className="px-5 py-16 text-center">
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
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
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

                  <p className="mt-3 text-xs text-gray-400">
                    Source: {selectedOrder.orderSource}
                  </p>
                </div>

                <div className="rounded-xl border border-gray-200 p-4">
                  <h3 className="mb-4 flex items-center gap-2 font-semibold text-gray-900">
                    <MapPin size={17} className="text-[#D64E3D]" />
                    Shipping Address
                  </h3>

                  <p className="font-medium text-gray-800">
                    {selectedOrder.shippingAddress?.name ||
                      selectedOrder.customerName}
                  </p>

                  <p className="mt-2 text-sm leading-6 text-gray-600">
                    {selectedOrder.shippingAddress?.address || "N/A"}
                  </p>

                  <p className="mt-2 text-sm leading-6 text-gray-600">
                    {[
                      selectedOrder.shippingAddress?.upazila ||
                        selectedOrder.shippingAddress?.area,
                      selectedOrder.shippingAddress?.district ||
                        selectedOrder.shippingAddress?.city,
                      selectedOrder.shippingAddress?.division,
                      selectedOrder.shippingAddress?.postalCode,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>

                  <p className="mt-2 text-sm text-gray-500">
                    {selectedOrder.shippingAddress?.phone ||
                      selectedOrder.customerPhone}
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <h3 className="mb-3 flex items-center gap-2 font-semibold text-gray-900">
                  <Package size={17} className="text-[#D64E3D]" />
                  Order Items ({selectedOrder.items?.length || 0})
                </h3>

                <div className="overflow-x-auto rounded-xl border border-gray-200">
                  <table className="w-full min-w-[560px] text-left text-sm">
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
                      {selectedOrder.items?.map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-3">
                            <p className="font-medium text-gray-800">
                              {item.productName}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              Variant:{" "}
                              {String(item.variantSnapshot?.name || "N/A")}
                            </p>

                            <p className="mt-1 text-xs text-gray-400">
                              {item.unitName}
                            </p>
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

                      {selectedOrder.items?.length === 0 && (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-4 py-8 text-center text-gray-500"
                          >
                            No items found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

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

              <div className="mt-6">
                <h3 className="mb-3 flex items-center gap-2 font-semibold text-gray-900">
                  <CreditCard size={17} className="text-[#D64E3D]" />
                  Payments
                </h3>

                {selectedOrder.payments?.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-gray-300 p-4 text-sm text-gray-500">
                    No payment records available.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedOrder.payments?.map((payment) => (
                      <div
                        key={payment.id}
                        className="flex flex-col justify-between gap-2 rounded-xl border border-gray-200 p-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="font-medium text-gray-800">
                            {payment.paymentMethod}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {payment.transactionId ||
                              payment.gatewayName ||
                              "No transaction ID"}
                          </p>

                          <p className="mt-1 text-xs text-gray-400">
                            {payment.type}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-gray-800">
                            {money(payment.amount)}
                          </span>

                          <StatusBadge value={payment.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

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
                          {selectedOrder.shipment.courierName ||
                            "Courier not specified"}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          Tracking:{" "}
                          {selectedOrder.shipment.trackingNumber || "N/A"}
                        </p>
                      </div>

                      <StatusBadge value={selectedOrder.shipment.status} />
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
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
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-gray-300 p-4 text-sm text-gray-500">
                    No shipment has been created for this order.
                  </p>
                )}
              </div>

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

              <div className="mt-6 rounded-xl border border-gray-200 p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      Update Order Status
                    </h3>

                    <p className="mt-1 text-xs text-gray-500">
                      Demo only — changes are not saved to the server.
                    </p>
                  </div>

                  <select
                    value={selectedOrder.orderStatus}
                    onChange={(e) =>
                      updateOrderStatus(selectedOrder.id, e.target.value)
                    }
                    className="h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none focus:border-[#D64E3D]"
                  >
                    {[
                      "pending",
                      "confirmed",
                      "processing",
                      "shipped",
                      "delivered",
                      "cancelled",
                    ].map((status) => (
                      <option key={status} value={status}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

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
