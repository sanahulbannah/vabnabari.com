
/* eslint-disable react-hooks/purity */

"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Search,
  Eye,
  Pencil,
  Truck,
  PackageCheck,
  Clock3,
  MapPin,
  X,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ClipboardList,
  CheckCircle2,
} from "lucide-react";
import { fetchAllDashboardOrders } from "@/lib/dashboard-orders";

type ShipmentStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "in_transit"
  | "delivered"
  | "failed"
  | "returned"
  | "cancelled";

type Shipment = {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  courierName: string;
  trackingNumber: string | null;
  consignmentId: string | null;
  deliveryCharge: number;
  codAmount: number;
  status: ShipmentStatus;
  shippedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
  orderStatus: string;
};

type DashboardOrder = {
  id: string | number;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  orderStatus: string;
  grandTotal: string | number;
  deliveryCharge: string | number;
  createdAt: string;
  updatedAt: string;
  shipmentByOrderId?: {
    id: string | number;
    courierName: string;
    trackingNumber?: string | null;
    consignmentId?: string | null;
    deliveryCharge?: string | number;
    codAmount?: string | number;
    status: string;
    shippedAt?: string | null;
    deliveredAt?: string | null;
    createdAt: string;
    updatedAt: string;
  } | null;
};

const statusOptions: { value: ShipmentStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "in_transit", label: "In Transit" },
  { value: "delivered", label: "Delivered" },
  { value: "failed", label: "Failed" },
  { value: "returned", label: "Returned" },
  { value: "cancelled", label: "Cancelled" },
];

const shipmentSchema = z.object({
  trackingNumber: z.string().optional(),
  consignmentId: z.string().optional(),
  deliveryCharge: z
    .string()
    .min(1, "Delivery charge is required")
    .refine((value) => !isNaN(Number(value)) && Number(value) >= 0, "Invalid amount"),
  codAmount: z
    .string()
    .min(1, "COD amount is required")
    .refine((value) => !isNaN(Number(value)) && Number(value) >= 0, "Invalid amount"),
  status: z.enum([
    "pending",
    "processing",
    "shipped",
    "in_transit",
    "delivered",
    "failed",
    "returned",
    "cancelled",
  ]),
  shippedAt: z.string().optional(),
  deliveredAt: z.string().optional(),
});

type ShipmentFormValues = z.infer<typeof shipmentSchema>;

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "https://api.vabnabari.com/api";

const money = (amount: number) =>
  `৳${amount.toLocaleString("en-BD", {
    maximumFractionDigits: 2,
  })}`;

const formatDate = (value: string | null) => {
  if (!value) return "—";

  return new Date(value).toLocaleString("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const toDateTimeLocal = (value: string | null) => {
  if (!value) return "";

  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
};

const statusStyle: Record<ShipmentStatus, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  processing: "bg-blue-50 text-blue-700 border-blue-200",
  shipped: "bg-indigo-50 text-indigo-700 border-indigo-200",
  in_transit: "bg-violet-50 text-violet-700 border-violet-200",
  delivered: "bg-green-50 text-green-700 border-green-200",
  failed: "bg-red-50 text-red-700 border-red-200",
  returned: "bg-orange-50 text-orange-700 border-orange-200",
  cancelled: "bg-gray-100 text-gray-600 border-gray-200",
};

const statusLabel = (status: ShipmentStatus) =>
  statusOptions.find((item) => item.value === status)?.label ?? status;

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      {children}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#D64E3D] focus:ring-2 focus:ring-[#D64E3D]/10";

export default function DeliveryPage() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [courierFilter, setCourierFilter] = useState("all");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [modal, setModal] = useState<"edit" | "view" | null>(null);
  const [selected, setSelected] = useState<Shipment | null>(null);

  const form = useForm<ShipmentFormValues>({
    resolver: zodResolver(shipmentSchema),
    defaultValues: {
      trackingNumber: "",
      consignmentId: "",
      deliveryCharge: "80",
      codAmount: "0",
      status: "pending",
      shippedAt: "",
      deliveredAt: "",
    },
  });

  // Load all Steadfast shipments
  const loadDeliveryData = async () => {
    try {
      setLoading(true);
      setError("");

      const orders = await fetchAllDashboardOrders<DashboardOrder>(API_URL);

      const nextShipments = orders
        .filter((order) => order.shipmentByOrderId)
        .map((order): Shipment => {
          const shipment = order.shipmentByOrderId!;

          return {
            id: String(shipment.id),
            orderId: String(order.id),
            orderNumber: order.orderNumber,
            customerName: order.customerName,
            customerPhone: order.customerPhone,
            courierName: shipment.courierName,
            trackingNumber: shipment.trackingNumber ?? null,
            consignmentId: shipment.consignmentId ?? null,
            deliveryCharge: Number(shipment.deliveryCharge ?? 0),
            codAmount: Number(shipment.codAmount ?? 0),
            status: shipment.status as ShipmentStatus,
            shippedAt: shipment.shippedAt ?? null,
            deliveredAt: shipment.deliveredAt ?? null,
            createdAt: shipment.createdAt,
            updatedAt: shipment.updatedAt,
            orderStatus: order.orderStatus,
          };
        });

      setShipments(nextShipments);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Delivery data load failed."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDeliveryData();
  }, []);

  // Update order status
  const updateOrderStatus = async (
    orderId: string,
    orderStatus: string
  ) => {
    const response = await fetch(`${API_URL}/orders/${orderId}`, {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ orderStatus }),
    });

    const result = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(result?.message || "Order status update failed.");
    }
  };


  const updateShipment = async (
    orderId: string,
    values: ShipmentFormValues
  ) => {
    const response = await fetch(`${API_URL}/shipments/${orderId}`, {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        courierName: "Steadfast",
        trackingNumber: values.trackingNumber?.trim() || null,
        consignmentId: values.consignmentId?.trim() || null,
        deliveryCharge: Number(values.deliveryCharge),
        codAmount: Number(values.codAmount),
        status: values.status,
        shippedAt: values.shippedAt
          ? new Date(values.shippedAt).toISOString()
          : null,
        deliveredAt: values.deliveredAt
          ? new Date(values.deliveredAt).toISOString()
          : null,
      }),
    });

    const result = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(result?.message || "Shipment update failed.");
    }
  };

  // Search and filters
  const filtered = useMemo(() => {
    return shipments.filter((item) => {
      const keyword = search.toLowerCase();

      const matchesSearch =
        item.orderNumber.toLowerCase().includes(keyword) ||
        item.customerName.toLowerCase().includes(keyword) ||
        item.customerPhone.includes(keyword) ||
        item.courierName.toLowerCase().includes(keyword) ||
        (item.trackingNumber ?? "").toLowerCase().includes(keyword) ||
        (item.consignmentId ?? "").toLowerCase().includes(keyword);

      const matchesStatus =
        statusFilter === "all" || item.status === statusFilter;

      const matchesCourier =
        courierFilter === "all" || item.courierName === courierFilter;

      return matchesSearch && matchesStatus && matchesCourier;
    });
  }, [shipments, search, statusFilter, courierFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  const paginated = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  // Dashboard statistics
  const stats = [
    {
      label: "Total Shipments",
      value: shipments.length,
      icon: Truck,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "Pending",
      value: shipments.filter((item) => item.status === "pending").length,
      icon: Clock3,
      color: "bg-amber-50 text-amber-600",
    },
    {
      label: "In Transit",
      value: shipments.filter(
        (item) =>
          item.status === "in_transit" || item.status === "shipped"
      ).length,
      icon: MapPin,
      color: "bg-violet-50 text-violet-600",
    },
    {
      label: "Delivered",
      value: shipments.filter((item) => item.status === "delivered").length,
      icon: PackageCheck,
      color: "bg-green-50 text-green-600",
    },
  ];

  // Open edit modal
  const openEdit = (shipment: Shipment) => {
    setSelected(shipment);

    form.reset({
      trackingNumber: shipment.trackingNumber ?? "",
      consignmentId: shipment.consignmentId ?? "",
      deliveryCharge: String(shipment.deliveryCharge),
      codAmount: String(shipment.codAmount),
      status: shipment.status,
      shippedAt: toDateTimeLocal(shipment.shippedAt),
      deliveredAt: toDateTimeLocal(shipment.deliveredAt),
    });

    setModal("edit");
  };

  // Save edited shipment
  const onSubmit = async (values: ShipmentFormValues) => {
    if (!selected) return;

    try {
      setError("");

      await updateShipment(selected.orderId, values);

      if (
        values.status === "delivered" &&
        selected.orderStatus !== "delivered"
      ) {
        await updateOrderStatus(selected.orderId, "delivered");
      }

      await loadDeliveryData();

      setModal(null);
      setSelected(null);
      form.reset();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Shipment update failed."
      );
    }
  };

  // Change status from table
  const updateStatus = async (
    shipment: Shipment,
    status: ShipmentStatus
  ) => {
    try {
      setUpdatingId(shipment.id);
      setError("");

      const values: ShipmentFormValues = {
        trackingNumber: shipment.trackingNumber ?? "",
        consignmentId: shipment.consignmentId ?? "",
        deliveryCharge: String(shipment.deliveryCharge),
        codAmount: String(shipment.codAmount),
        status,
        shippedAt:
          status === "shipped" || status === "in_transit"
            ? toDateTimeLocal(shipment.shippedAt ?? new Date().toISOString())
            : toDateTimeLocal(shipment.shippedAt),
        deliveredAt:
          status === "delivered"
            ? toDateTimeLocal(new Date().toISOString())
            : toDateTimeLocal(shipment.deliveredAt),
      };

      await updateShipment(shipment.orderId, values);

      if (status === "delivered" && shipment.orderStatus !== "delivered") {
        await updateOrderStatus(shipment.orderId, "delivered");
      }

      await loadDeliveryData();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Shipment status update failed."
      );

      await loadDeliveryData();
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="min-h-screen space-y-6 bg-[#F8F8F8] p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 flex items-center gap-2 text-sm text-gray-500">
            <span>Dashboard</span>
            <span>/</span>
            <span className="text-[#D64E3D]">Delivery</span>
          </div>

          <h1 className="text-2xl font-bold text-gray-900">
            Delivery Management
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage Steadfast shipments and delivery progress.
          </p>
        </div>

        <button
          onClick={() => void loadDeliveryData()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D64E3D] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#bd4032] disabled:opacity-60"
        >
          <RefreshCw
            size={18}
            className={loading ? "animate-spin" : ""}
          />
          Refresh Shipments
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          <span>{error}</span>

          <button
            type="button"
            onClick={() => void loadDeliveryData()}
            className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex items-center gap-2 rounded-lg border border-gray-100 bg-white px-4 py-3 text-sm text-gray-500">
          <RefreshCw size={16} className="animate-spin" />
          Loading shipments...
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">{stat.label}</p>

                  <p className="mt-2 text-2xl font-bold text-gray-900">
                    {stat.value}
                  </p>
                </div>

                <div className={`rounded-xl p-3 ${stat.color}`}>
                  <Icon size={22} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-semibold text-gray-900">All Shipments</h2>

            <p className="mt-0.5 text-xs text-gray-500">
              Track and manage your Steadfast deliveries.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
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
                placeholder="Search order, customer, tracking..."
                className="w-full rounded-lg border border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#D64E3D] sm:w-72"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#D64E3D]"
            >
              <option value="all">All Status</option>

              {statusOptions.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>

            <select
              value={courierFilter}
              onChange={(e) => {
                setCourierFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#D64E3D]"
            >
              <option value="all">All Couriers</option>

              {Array.from(
                new Set(shipments.map((item) => item.courierName))
              ).map((courier) => (
                <option key={courier} value={courier}>
                  {courier}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-5 py-3.5 font-semibold">
                  Order / Customer
                </th>
                <th className="px-5 py-3.5 font-semibold">Courier</th>
                <th className="px-5 py-3.5 font-semibold">Tracking</th>
                <th className="px-5 py-3.5 font-semibold">COD Amount</th>
                <th className="px-5 py-3.5 font-semibold">Status</th>
                <th className="px-5 py-3.5 font-semibold">Created</th>
                <th className="px-5 py-3.5 text-right font-semibold">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {paginated.map((shipment) => (
                <tr
                  key={shipment.id}
                  className="transition hover:bg-gray-50/70"
                >
                  <td className="px-5 py-4">
                    <p className="font-semibold text-gray-900">
                      {shipment.orderNumber}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      {shipment.customerName} · {shipment.customerPhone}
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-gray-100 p-2 text-gray-600">
                        <Truck size={16} />
                      </span>

                      <span className="font-medium text-gray-700">
                        {shipment.courierName}
                      </span>
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <p className="font-medium text-gray-700">
                      {shipment.trackingNumber || "Not assigned"}
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      {shipment.consignmentId || "No consignment ID"}
                    </p>
                  </td>

                  <td className="px-5 py-4 font-semibold text-gray-800">
                    {money(shipment.codAmount)}
                  </td>

                  <td className="px-5 py-4">
                    <select
                      value={shipment.status}
                      disabled={updatingId === shipment.id}
                      onChange={(e) =>
                        void updateStatus(
                          shipment,
                          e.target.value as ShipmentStatus
                        )
                      }
                      className={`rounded-full border px-2.5 py-1.5 text-xs font-semibold outline-none disabled:opacity-50 ${statusStyle[shipment.status]}`}
                    >
                      {statusOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="px-5 py-4 text-xs text-gray-500">
                    {formatDate(shipment.createdAt)}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-1">
                      <button
                        title="View details"
                        onClick={() => {
                          setSelected(shipment);
                          setModal("view");
                        }}
                        className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                      >
                        <Eye size={17} />
                      </button>

                      <button
                        title="Edit shipment"
                        onClick={() => openEdit(shipment)}
                        className="rounded-lg p-2 text-gray-500 hover:bg-orange-50 hover:text-[#D64E3D]"
                      >
                        <Pencil size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {paginated.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center">
                    <div className="mx-auto flex max-w-xs flex-col items-center">
                      <ClipboardList size={34} className="text-gray-300" />

                      <p className="mt-3 font-semibold text-gray-700">
                        No shipments found
                      </p>

                      <p className="mt-1 text-sm text-gray-400">
                        Steadfast shipments will appear here after booking.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <span>Rows per page</span>

            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="rounded-md border border-gray-200 bg-white px-2 py-1.5 outline-none"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
            </select>

            <span>
              Showing {filtered.length ? (currentPage - 1) * pageSize + 1 : 0}–
              {Math.min(currentPage * pageSize, filtered.length)} of{" "}
              {filtered.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              disabled={currentPage === 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={17} />
            </button>

            <span className="min-w-20 text-center text-sm text-gray-600">
              Page {currentPage} of {totalPages}
            </span>

            <button
              disabled={currentPage === totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {modal === "edit" && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  Edit Shipment
                </h3>

                <p className="mt-0.5 text-xs text-gray-500">
                  {selected.orderNumber} · Steadfast
                </p>
              </div>

              <button
                onClick={() => setModal(null)}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={form.handleSubmit(onSubmit)}>
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field label="Order Number">
                    <input
                      value={selected.orderNumber}
                      readOnly
                      className={`${inputClass} bg-gray-50`}
                    />
                  </Field>
                </div>

                <Field label="Courier Name">
                  <input
                    value="Steadfast"
                    readOnly
                    className={`${inputClass} bg-gray-50`}
                  />
                </Field>

                <Field label="Tracking Number">
                  <input
                    {...form.register("trackingNumber")}
                    placeholder="Enter tracking number"
                    className={inputClass}
                  />
                </Field>

                <Field label="Consignment ID">
                  <input
                    {...form.register("consignmentId")}
                    placeholder="Enter consignment ID"
                    className={inputClass}
                  />
                </Field>

                <Field
                  label="Delivery Charge (৳)"
                  error={form.formState.errors.deliveryCharge?.message}
                >
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    {...form.register("deliveryCharge")}
                    className={inputClass}
                  />
                </Field>

                <Field
                  label="COD Amount (৳)"
                  error={form.formState.errors.codAmount?.message}
                >
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    {...form.register("codAmount")}
                    className={inputClass}
                  />
                </Field>

                <Field label="Shipment Status">
                  <select
                    {...form.register("status")}
                    className={inputClass}
                  >
                    {statusOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Shipped At">
                  <input
                    type="datetime-local"
                    {...form.register("shippedAt")}
                    className={inputClass}
                  />
                </Field>

                <Field label="Delivered At">
                  <input
                    type="datetime-local"
                    {...form.register("deliveredAt")}
                    className={inputClass}
                  />
                </Field>
              </div>

              <div className="flex justify-end gap-2 border-t border-gray-100 bg-gray-50 px-5 py-4">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={form.formState.isSubmitting}
                  className="rounded-lg bg-[#D64E3D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#bd4032] disabled:opacity-60"
                >
                  {form.formState.isSubmitting
                    ? "Saving..."
                    : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {modal === "view" && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900">
                  Shipment Details
                </h3>

                <p className="mt-0.5 text-xs text-gray-500">
                  {selected.orderNumber}
                </p>
              </div>

              <button
                onClick={() => setModal(null)}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5">
              <div className="flex items-center justify-between rounded-xl bg-gray-50 p-4">
                <div>
                  <p className="text-xs text-gray-500">Shipment Status</p>

                  <span
                    className={`mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${statusStyle[selected.status]}`}
                  >
                    {statusLabel(selected.status)}
                  </span>
                </div>

                <Truck size={30} className="text-[#D64E3D]" />
              </div>

              <div>
                <h4 className="mb-3 text-sm font-semibold text-gray-900">
                  Order & Customer
                </h4>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-400">Order Number</p>
                    <p className="mt-1 text-sm font-medium text-gray-800">
                      {selected.orderNumber}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">Customer</p>
                    <p className="mt-1 text-sm font-medium text-gray-800">
                      {selected.customerName}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">Phone</p>
                    <p className="mt-1 text-sm font-medium text-gray-800">
                      {selected.customerPhone}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">Order ID</p>
                    <p className="mt-1 text-sm font-medium text-gray-800">
                      {selected.orderId}
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <h4 className="mb-3 text-sm font-semibold text-gray-900">
                  Courier Information
                </h4>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-400">Courier</p>
                    <p className="mt-1 text-sm font-medium text-gray-800">
                      {selected.courierName}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">Tracking Number</p>
                    <p className="mt-1 text-sm font-medium text-gray-800">
                      {selected.trackingNumber || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">Consignment ID</p>
                    <p className="mt-1 text-sm font-medium text-gray-800">
                      {selected.consignmentId || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">Delivery Charge</p>
                    <p className="mt-1 text-sm font-medium text-gray-800">
                      {money(selected.deliveryCharge)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">COD Amount</p>
                    <p className="mt-1 text-sm font-semibold text-gray-900">
                      {money(selected.codAmount)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <h4 className="mb-3 text-sm font-semibold text-gray-900">
                  Delivery Timeline
                </h4>

                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      size={17}
                      className="mt-0.5 text-green-500"
                    />

                    <div>
                      <p className="text-sm font-medium text-gray-700">
                        Shipment Created
                      </p>

                      <p className="text-xs text-gray-400">
                        {formatDate(selected.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Truck size={17} className="mt-0.5 text-blue-500" />

                    <div>
                      <p className="text-sm font-medium text-gray-700">
                        Shipped At
                      </p>

                      <p className="text-xs text-gray-400">
                        {formatDate(selected.shippedAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <PackageCheck
                      size={17}
                      className="mt-0.5 text-green-500"
                    />

                    <div>
                      <p className="text-sm font-medium text-gray-700">
                        Delivered At
                      </p>

                      <p className="text-xs text-gray-400">
                        {formatDate(selected.deliveredAt)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-100 bg-gray-50 px-5 py-4">
              <button
                onClick={() => setModal(null)}
                className="rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-600"
              >
                Close
              </button>

              <button
                onClick={() => openEdit(selected)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#D64E3D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#bd4032]"
              >
                <Pencil size={15} />
                Edit Shipment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
