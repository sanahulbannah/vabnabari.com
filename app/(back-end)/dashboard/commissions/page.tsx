/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  Search,
  Wallet,
  Clock3,
  CheckCircle2,
  XCircle,
  MoreHorizontal,
  Eye,
  Check,
  X,
  CalendarDays,
  UserRound,
  ShoppingBag,
  FileText,
  RefreshCw,
} from "lucide-react";

type CommissionStatus = "pending" | "approved" | "rejected";
type CommissionType = "fixed" | "percentage";

type Commission = {
  id: string;
  moderatorId: string;
  moderatorName: string;
  moderatorPhone: string;
  orderId: string;
  orderNumber: string;
  orderItemId: string | null;
  productName: string | null;
  ruleId: string;
  ruleName: string;
  ruleSnapshot: {
    type?: CommissionType;
    value?: number | string;
    calculationBasis?: string;
    [key: string]: unknown;
  };
  commissionRate: string;
  eligibleQuantity: string | null;
  baseAmount: string;
  commissionAmount: string;
  adjustmentAmount: string;
  status: CommissionStatus;
  approvedBy: string | null;
  approvedAt: string | null;
  createdAt: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "https://api.vabnabari.com/api";

const money = (value: string | number) =>
  `৳${Number(value || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const statusStyles: Record<CommissionStatus, string> = {
  pending: "bg-amber-50 text-amber-600",
  approved: "bg-emerald-50 text-emerald-600",
  rejected: "bg-red-50 text-red-600",
};

function StatusBadge({ status }: { status: CommissionStatus }) {
  const Icon =
    status === "approved"
      ? CheckCircle2
      : status === "rejected"
        ? XCircle
        : Clock3;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${statusStyles[status]}`}
    >
      <Icon size={13} />
      {status}
    </span>
  );
}

function StatCard({
  title,
  value,
  subtitle,
  icon,
  iconColor,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: ReactNode;
  iconColor: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconColor}`}
        >
          {icon}
        </div>
        <span className="text-xs text-gray-400">Overview</span>
      </div>

      <h3 className="mt-4 text-2xl font-bold text-gray-900">{value}</h3>
      <p className="mt-1 text-sm font-medium text-gray-700">{title}</p>
      <p className="mt-1 text-xs text-gray-400">{subtitle}</p>
    </div>
  );
}

function DetailBox({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-gray-50 p-3">
      <div className="rounded-lg bg-white p-2 text-[#D64E3D] shadow-sm">
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-xs text-gray-400">{label}</p>
        <p className="mt-1 wrap-break-word text-sm font-semibold text-gray-800">
          {value}
        </p>
      </div>
    </div>
  );
}

function AmountRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span
        className={strong ? "font-semibold text-gray-900" : "text-gray-500"}
      >
        {label}
      </span>

      <span
        className={
          strong ? "font-bold text-[#D64E3D]" : "font-medium text-gray-800"
        }
      >
        {value}
      </span>
    </div>
  );
}

export default function CommissionsPage() {
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [today, setToday] = useState<Date | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");

  const [selectedCommission, setSelectedCommission] =
    useState<Commission | null>(null);
    
  const [menuId, setMenuId] = useState<string | null>(null);

  const getCommissions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const res = await fetch(`${API_URL}/commissions`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        cache: "no-store",
      });

      const result = await res.json();

      if (!res.ok || result.success === false) {
        throw new Error(result.message || "Failed to load commissions");
      }

      setCommissions(result.data ?? []);
    } catch (error) {
      console.error("Get Commissions Error:", error);
      setError(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void getCommissions();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [getCommissions]);

  useEffect(() => {
    setToday(new Date());
  }, []);

  const updateStatus = async (id: string, status: "approved" | "rejected") => {
    const confirmed = window.confirm(
      `Are you sure you want to ${status} this commission?`,
    );

    if (!confirmed) return;

    try {
      setActionLoading(id);

      const res = await fetch(`${API_URL}/commissions/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ status }),
      });

      const result = await res.json();

      if (!res.ok || result.success === false) {
        throw new Error(result.message || `Failed to ${status} commission`);
      }

      const updatedCommission: Commission = result.data;

      setCommissions((prev) =>
        prev.map((item) =>
          item.id === id ? updatedCommission : item
        )
      );

      // Pending filter থাকলে updated commission লুকিয়ে যেতে পারে,
      // তাই update-এর পর All Status দেখানো হচ্ছে।
      setStatusFilter("all");

      // Modal আগে থেকেই খোলা থাকলে তার তথ্যও update হবে।
      setSelectedCommission((prev) =>
        prev?.id === id ? updatedCommission : prev
      );

      setMenuId(null);
    } catch (error) {
      console.error("Commission Update Error:", error);
      alert(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setActionLoading(null);
    }
  };

  const pendingCommissions = commissions.filter(
    (item) => item.status === "pending",
  );

  const approvedCommissions = commissions.filter(
    (item) => item.status === "approved",
  );

  const rejectedCommissions = commissions.filter(
    (item) => item.status === "rejected",
  );

  const totalCommission = approvedCommissions.reduce(
    (sum, item) =>
      sum + Number(item.commissionAmount) + Number(item.adjustmentAmount),
    0,
  );

  const pendingAmount = pendingCommissions.reduce(
    (sum, item) =>
      sum + Number(item.commissionAmount) + Number(item.adjustmentAmount),
    0,
  );

  const filteredCommissions = useMemo(() => {
    if (!today) return [];
    const todayString = today.toLocaleDateString("en-CA");

    return commissions.filter((item) => {
      const keyword = search.toLowerCase().trim();

      const matchesSearch =
        item.orderNumber?.toLowerCase().includes(keyword) ||
        item.moderatorName?.toLowerCase().includes(keyword) ||
        item.moderatorPhone?.includes(keyword) ||
        item.ruleName?.toLowerCase().includes(keyword) ||
        (item.productName?.toLowerCase().includes(keyword) ?? false);

      const matchesStatus =
        statusFilter === "all" || item.status === statusFilter;

      const itemDate = new Date(item.createdAt);
      const itemDateString = itemDate.toLocaleDateString("en-CA");

      const matchesDate =
        dateFilter === "all" ||
        (dateFilter === "today" && itemDateString === todayString) ||
        (dateFilter === "week" &&
          itemDate.getTime() >= today.getTime() - 7 * 24 * 60 * 60 * 1000) ||
        (dateFilter === "month" &&
          itemDate.getMonth() === today.getMonth() &&
          itemDate.getFullYear() === today.getFullYear());

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [commissions, search, statusFilter, dateFilter, today]);

  const getCommissionType = (item: Commission) => {
    const type = item.ruleSnapshot?.type;
    const value = item.ruleSnapshot?.value ?? item.commissionRate;

    if (type === "fixed") {
      return `${money(Number(value))} / Order`;
    }

    if (type === "percentage") {
      return `${value}%`;
    }

    return item.commissionRate;
  };

  return (
    <div className="min-h-screen space-y-6 bg-[#F8F9FB] p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-gray-400">
            <span>Dashboard</span>
            <span>/</span>
            <span className="text-[#D64E3D]">Commissions</span>
          </div>

          <h1 className="text-2xl font-bold text-gray-900">Commissions</h1>

          <p className="mt-1 text-sm text-gray-500">
            Track moderator commissions and manage approvals.
          </p>
        </div>

        <button
          onClick={getCommissions}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Approved Commission"
          value={money(totalCommission)}
          subtitle="Net approved amount"
          icon={<Wallet size={21} />}
          iconColor="bg-emerald-50 text-emerald-600"
        />

        <StatCard
          title="Pending Amount"
          value={money(pendingAmount)}
          subtitle={`${pendingCommissions.length} awaiting approval`}
          icon={<Clock3 size={21} />}
          iconColor="bg-amber-50 text-amber-600"
        />

        <StatCard
          title="Approved Records"
          value={String(approvedCommissions.length)}
          subtitle="Successfully approved"
          icon={<CheckCircle2 size={21} />}
          iconColor="bg-blue-50 text-blue-600"
        />

        <StatCard
          title="Rejected Records"
          value={String(rejectedCommissions.length)}
          subtitle="Rejected commissions"
          icon={<XCircle size={21} />}
          iconColor="bg-red-50 text-red-600"
        />
      </div>

      {/* Commission Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-gray-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-semibold text-gray-900">Commission Records</h2>

            <p className="mt-1 text-xs text-gray-400">
              {filteredCommissions.length} records found
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order, moderator..."
                className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 pl-10 pr-4 text-sm outline-none transition focus:border-[#D64E3D] focus:bg-white sm:w-64"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-[#D64E3D]"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>

            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-[#D64E3D]"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="week">Last 7 Days</option>
              <option value="month">This Month</option>
            </select>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-16">
            <RefreshCw className="animate-spin text-[#D64E3D]" size={28} />
            <p className="mt-3 text-sm text-gray-500">Loading commissions...</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="px-6 py-12 text-center">
            <XCircle className="mx-auto text-red-500" size={32} />
            <p className="mt-3 font-semibold text-gray-700">
              Failed to load commissions
            </p>
            <p className="mt-1 text-sm text-red-500">{error}</p>

            <button
              onClick={getCommissions}
              className="mt-4 rounded-xl bg-[#D64E3D] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Table */}
        {!loading && !error && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">
              <thead className="bg-gray-50/80">
                <tr className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  <th className="px-6 py-4">Order Details</th>
                  <th className="px-6 py-4">Moderator</th>
                  <th className="px-6 py-4">Commission Rule</th>
                  <th className="px-6 py-4">Base Amount</th>
                  <th className="px-6 py-4">Commission</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredCommissions.map((item) => (
                  <tr key={item.id} className="transition hover:bg-gray-50/70">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-gray-800">
                        {item.orderNumber}
                      </p>

                      <p className="mt-1 max-w-[190px] truncate text-xs text-gray-400">
                        {item.productName ?? "Order level commission"}
                      </p>

                      <p className="mt-1 text-[11px] text-gray-400">
                        {new Date(item.createdAt).toLocaleDateString("en-GB")}
                      </p>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF0EC] text-xs font-bold text-[#D64E3D]">
                          {item.moderatorName
                            ?.split(" ")
                            .map((word) => word[0])
                            .slice(0, 2)
                            .join("")}
                        </div>

                        <div>
                          <p className="text-sm font-semibold text-gray-800">
                            {item.moderatorName}
                          </p>

                          <p className="mt-1 text-xs text-gray-400">
                            {item.moderatorPhone}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-gray-700">
                        {item.ruleName}
                      </p>

                      <p className="mt-1 text-xs text-gray-400">
                        {getCommissionType(item)}
                      </p>
                    </td>

                    <td className="px-6 py-4 text-sm font-medium text-gray-700">
                      {money(item.baseAmount)}
                    </td>

                    <td className="px-6 py-4">
                      <p className="font-bold text-gray-900">
                        {money(
                          Number(item.commissionAmount) +
                            Number(item.adjustmentAmount),
                        )}
                      </p>

                      {Number(item.adjustmentAmount) !== 0 && (
                        <p className="mt-1 text-xs text-gray-400">
                          Adjustment: {money(item.adjustmentAmount)}
                        </p>
                      )}
                    </td>

                    <td className="px-6 py-4">
                      <StatusBadge status={item.status} />
                    </td>

                    <td className="relative px-6 py-4 text-right">
                      <button
                        onClick={() =>
                          setMenuId(menuId === item.id ? null : item.id)
                        }
                        className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                      >
                        <MoreHorizontal size={19} />
                      </button>

                      {menuId === item.id && (
                        <div className="absolute right-8 top-12 z-20 w-48 rounded-xl border border-gray-100 bg-white p-1.5 text-left shadow-xl">
                          <button
                            onClick={() => {
                              setSelectedCommission(item);
                              setMenuId(null);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-gray-600 hover:bg-gray-50"
                          >
                            <Eye size={15} />
                            View Details
                          </button>

                          {item.status === "pending" && (
                            <>
                              <button
                                disabled={actionLoading === item.id}
                                onClick={() =>
                                  updateStatus(item.id, "approved")
                                }
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-emerald-600 hover:bg-emerald-50 disabled:opacity-50"
                              >
                                <Check size={15} />
                                Approve
                              </button>

                              <button
                                disabled={actionLoading === item.id}
                                onClick={() =>
                                  updateStatus(item.id, "rejected")
                                }
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-red-500 hover:bg-red-50 disabled:opacity-50"
                              >
                                <X size={15} />
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}

                {filteredCommissions.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-16 text-center">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                        <Wallet size={22} />
                      </div>

                      <p className="mt-3 font-semibold text-gray-700">
                        No commission records found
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

        {!loading && !error && (
          <div className="flex flex-col gap-2 border-t border-gray-100 px-6 py-4 text-xs text-gray-400 sm:flex-row sm:justify-between">
            <span>
              Showing {filteredCommissions.length} of {commissions.length}{" "}
              records
            </span>

            <span>Commission Management</span>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selectedCommission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-[2px]">
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Commission Details
                </h2>

                <p className="mt-1 text-xs text-gray-400">
                  Commission ID: #{selectedCommission.id}
                </p>
              </div>

              <button
                onClick={() => setSelectedCommission(null)}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="flex flex-col justify-between gap-3 rounded-xl bg-[#FFF5F2] p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-medium text-gray-500">
                    Net Commission Amount
                  </p>

                  <h3 className="mt-2 text-3xl font-bold text-[#D64E3D]">
                    {money(
                      Number(selectedCommission.commissionAmount) +
                        Number(selectedCommission.adjustmentAmount),
                    )}
                  </h3>
                </div>

                <StatusBadge status={selectedCommission.status} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <DetailBox
                  icon={<ShoppingBag size={17} />}
                  label="Order Number"
                  value={selectedCommission.orderNumber}
                />

                <DetailBox
                  icon={<UserRound size={17} />}
                  label="Moderator"
                  value={selectedCommission.moderatorName}
                />

                <DetailBox
                  icon={<FileText size={17} />}
                  label="Commission Rule"
                  value={selectedCommission.ruleName}
                />

                <DetailBox
                  icon={<CalendarDays size={17} />}
                  label="Created At"
                  value={new Date(selectedCommission.createdAt).toLocaleString(
                    "en-GB",
                  )}
                />
              </div>

              <div className="rounded-xl border border-gray-100 p-4">
                <h3 className="mb-4 font-semibold text-gray-800">
                  Commission Calculation
                </h3>

                <div className="space-y-3 text-sm">
                  <AmountRow
                    label="Commission Type"
                    value={
                      selectedCommission.ruleSnapshot?.type === "fixed"
                        ? "Fixed"
                        : "Percentage"
                    }
                  />

                  <AmountRow
                    label="Base Amount"
                    value={money(selectedCommission.baseAmount)}
                  />

                  <AmountRow
                    label="Commission Rate / Value"
                    value={getCommissionType(selectedCommission)}
                  />

                  <AmountRow
                    label="Eligible Quantity"
                    value={
                      selectedCommission.eligibleQuantity ?? "Not specified"
                    }
                  />

                  <AmountRow
                    label="Commission Amount"
                    value={money(selectedCommission.commissionAmount)}
                  />

                  <AmountRow
                    label="Adjustment Amount"
                    value={money(selectedCommission.adjustmentAmount)}
                  />

                  <div className="border-t border-dashed border-gray-200 pt-3">
                    <AmountRow
                      label="Net Commission"
                      value={money(
                        Number(selectedCommission.commissionAmount) +
                          Number(selectedCommission.adjustmentAmount),
                      )}
                      strong
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-gray-100 p-4">
                <h3 className="mb-3 font-semibold text-gray-800">
                  Approval Information
                </h3>

                <div className="space-y-2 text-sm">
                  <AmountRow
                    label="Approved By"
                    value={selectedCommission.approvedBy ?? "Not approved"}
                  />

                  <AmountRow
                    label="Approved At"
                    value={
                      selectedCommission.approvedAt
                        ? new Date(
                            selectedCommission.approvedAt,
                          ).toLocaleString("en-GB")
                        : "Not approved"
                    }
                  />
                </div>
              </div>

              {selectedCommission.status === "pending" && (
                <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
                  <button
                    disabled={actionLoading === selectedCommission.id}
                    onClick={() =>
                      updateStatus(selectedCommission.id, "rejected")
                    }
                    className="rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-500 hover:bg-red-50 disabled:opacity-50"
                  >
                    Reject
                  </button>

                  <button
                    disabled={actionLoading === selectedCommission.id}
                    onClick={() =>
                      updateStatus(selectedCommission.id, "approved")
                    }
                    className="rounded-xl bg-[#D64E3D] px-5 py-3 text-sm font-semibold text-white hover:bg-[#bd4031] disabled:opacity-50"
                  >
                    {actionLoading === selectedCommission.id
                      ? "Processing..."
                      : "Approve Commission"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
