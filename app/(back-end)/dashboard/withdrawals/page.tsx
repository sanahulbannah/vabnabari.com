
"use client";

import { useMemo, useState } from "react";
import {
  Search,
  Wallet,
  Clock3,
  CheckCircle2,
  XCircle,
  Banknote,
  MoreHorizontal,
  Eye,
  Check,
  X,
  CalendarDays,
  UserRound,
  CreditCard,
  ArrowDownToLine,
  AlertCircle,
  Copy,
} from "lucide-react";

type WithdrawalStatus = "pending" | "approved" | "rejected" | "paid";

type Withdrawal = {
  id: string;
  userId: string;
  userName: string;
  userPhone: string;
  userEmail: string | null;
  withdrawalNumber: string;
  amount: string;
  charge: string;
  payableAmount: string;
  paymentMethod: string;
  accountName: string | null;
  accountNumber: string;
  transactionReference: string | null;
  status: WithdrawalStatus;
  approvedBy: string | null;
  approvedAt: string | null;
  paidAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
};

const initialWithdrawals: Withdrawal[] = [
  {
    id: "701",
    userId: "101",
    userName: "Rahim Ahmed",
    userPhone: "01712345678",
    userEmail: "rahim@example.com",
    withdrawalNumber: "WD-202612-001",
    amount: "5000.00",
    charge: "50.00",
    payableAmount: "4950.00",
    paymentMethod: "bKash",
    accountName: "Rahim Ahmed",
    accountNumber: "01712345678",
    transactionReference: null,
    status: "pending",
    approvedBy: null,
    approvedAt: null,
    paidAt: null,
    rejectionReason: null,
    createdAt: "2026-12-22T10:30:00.000Z",
  },
  {
    id: "702",
    userId: "102",
    userName: "Nusrat Jahan",
    userPhone: "01812345678",
    userEmail: "nusrat@example.com",
    withdrawalNumber: "WD-202612-002",
    amount: "8500.00",
    charge: "85.00",
    payableAmount: "8415.00",
    paymentMethod: "Nagad",
    accountName: "Nusrat Jahan",
    accountNumber: "01812345678",
    transactionReference: "TXN-NGD-88291",
    status: "paid",
    approvedBy: "Admin",
    approvedAt: "2026-12-22T12:00:00.000Z",
    paidAt: "2026-12-22T13:30:00.000Z",
    rejectionReason: null,
    createdAt: "2026-12-21T09:15:00.000Z",
  },
  {
    id: "703",
    userId: "103",
    userName: "Sakib Hasan",
    userPhone: "01912345678",
    userEmail: "sakib@example.com",
    withdrawalNumber: "WD-202612-003",
    amount: "3200.00",
    charge: "32.00",
    payableAmount: "3168.00",
    paymentMethod: "Bank Transfer",
    accountName: "Sakib Hasan",
    accountNumber: "1234567890123",
    transactionReference: null,
    status: "approved",
    approvedBy: "Admin",
    approvedAt: "2026-12-23T09:00:00.000Z",
    paidAt: null,
    rejectionReason: null,
    createdAt: "2026-12-22T14:20:00.000Z",
  },
  {
    id: "704",
    userId: "104",
    userName: "Mim Akter",
    userPhone: "01612345678",
    userEmail: null,
    withdrawalNumber: "WD-202612-004",
    amount: "2500.00",
    charge: "25.00",
    payableAmount: "2475.00",
    paymentMethod: "Rocket",
    accountName: "Mim Akter",
    accountNumber: "01612345678",
    transactionReference: null,
    status: "rejected",
    approvedBy: "Admin",
    approvedAt: "2026-12-23T11:00:00.000Z",
    paidAt: null,
    rejectionReason: "Account information could not be verified.",
    createdAt: "2026-12-23T08:10:00.000Z",
  },
  {
    id: "705",
    userId: "101",
    userName: "Rahim Ahmed",
    userPhone: "01712345678",
    userEmail: "rahim@example.com",
    withdrawalNumber: "WD-202612-005",
    amount: "12000.00",
    charge: "120.00",
    payableAmount: "11880.00",
    paymentMethod: "bKash",
    accountName: "Rahim Ahmed",
    accountNumber: "01712345678",
    transactionReference: null,
    status: "pending",
    approvedBy: null,
    approvedAt: null,
    paidAt: null,
    rejectionReason: null,
    createdAt: "2026-12-24T07:45:00.000Z",
  },
];

const money = (value: string | number) =>
  `৳${Number(value).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const statusStyles: Record<WithdrawalStatus, string> = {
  pending: "bg-amber-50 text-amber-600",
  approved: "bg-blue-50 text-blue-600",
  rejected: "bg-red-50 text-red-600",
  paid: "bg-emerald-50 text-emerald-600",
};

function StatusBadge({ status }: { status: WithdrawalStatus }) {
  const icons = {
    pending: Clock3,
    approved: CheckCircle2,
    rejected: XCircle,
    paid: CheckCircle2,
  };

  const Icon = icons[status];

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
  icon: React.ReactNode;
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

export default function WithdrawalsPage() {
  const [withdrawals, setWithdrawals] =
    useState<Withdrawal[]>(initialWithdrawals);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [methodFilter, setMethodFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");

  const [selected, setSelected] = useState<Withdrawal | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [transactionReference, setTransactionReference] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [actionModal, setActionModal] = useState<
    "pay" | "reject" | null
  >(null);

  const pendingItems = withdrawals.filter(
    (item) => item.status === "pending"
  );

  const approvedItems = withdrawals.filter(
    (item) => item.status === "approved"
  );

  const paidItems = withdrawals.filter(
    (item) => item.status === "paid"
  );

  const pendingAmount = pendingItems.reduce(
    (sum, item) => sum + Number(item.payableAmount),
    0
  );

  const paidAmount = paidItems.reduce(
    (sum, item) => sum + Number(item.payableAmount),
    0
  );

  const filteredWithdrawals = useMemo(() => {
    return withdrawals.filter((item) => {
      const keyword = search.toLowerCase();

      const matchesSearch =
        item.withdrawalNumber.toLowerCase().includes(keyword) ||
        item.userName.toLowerCase().includes(keyword) ||
        item.userPhone.includes(keyword) ||
        item.accountNumber.toLowerCase().includes(keyword);

      const matchesStatus =
        statusFilter === "all" || item.status === statusFilter;

      const matchesMethod =
        methodFilter === "all" || item.paymentMethod === methodFilter;

      const today = new Date().toISOString().slice(0, 10);
      const itemDate = item.createdAt.slice(0, 10);

      const matchesDate =
        dateFilter === "all" ||
        (dateFilter === "today" && itemDate === today) ||
        (dateFilter === "week" &&
          new Date(item.createdAt).getTime() >=
            Date.now() - 7 * 24 * 60 * 60 * 1000) ||
        (dateFilter === "month" &&
          itemDate.slice(0, 7) === today.slice(0, 7));

      return (
        matchesSearch &&
        matchesStatus &&
        matchesMethod &&
        matchesDate
      );
    });
  }, [withdrawals, search, statusFilter, methodFilter, dateFilter]);

  const updateWithdrawal = (
    id: string,
    changes: Partial<Withdrawal>
  ) => {
    setWithdrawals((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, ...changes } : item
      )
    );
  };

  const approveWithdrawal = (item: Withdrawal) => {
    if (
      !window.confirm(
        `Approve withdrawal ${item.withdrawalNumber}?`
      )
    ) {
      return;
    }

    updateWithdrawal(item.id, {
      status: "approved",
      approvedBy: "Admin",
      approvedAt: new Date().toISOString(),
      rejectionReason: null,
    });

    setSelected(null);
    setMenuId(null);
  };

  const rejectWithdrawal = () => {
    if (!selected) return;

    if (!rejectReason.trim()) {
      alert("Please enter a rejection reason.");
      return;
    }

    updateWithdrawal(selected.id, {
      status: "rejected",
      approvedBy: "Admin",
      approvedAt: new Date().toISOString(),
      rejectionReason: rejectReason.trim(),
    });

    setSelected(null);
    setActionModal(null);
    setRejectReason("");
  };

  const payWithdrawal = () => {
    if (!selected) return;

    if (!transactionReference.trim()) {
      alert("Please enter the transaction reference.");
      return;
    }

    updateWithdrawal(selected.id, {
      status: "paid",
      transactionReference: transactionReference.trim(),
      paidAt: new Date().toISOString(),
    });

    setSelected(null);
    setActionModal(null);
    setTransactionReference("");
  };

  const openDetails = (item: Withdrawal) => {
    setSelected(item);
    setTransactionReference(item.transactionReference ?? "");
    setRejectReason("");
    setMenuId(null);
  };

  const copyText = (value: string) => {
    navigator.clipboard?.writeText(value);
  };

  return (
    <div className="min-h-screen space-y-6 bg-[#F8F9FB] p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-gray-400">
            <span>Dashboard</span>
            <span>/</span>
            <span className="text-[#D64E3D]">Withdrawals</span>
          </div>

          <h1 className="text-2xl font-bold text-gray-900">
            Withdrawals
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage withdrawal requests, approvals and payments.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-600">
          <CalendarDays size={17} className="text-[#D64E3D]" />
          Withdrawal Overview
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Requests"
          value={String(withdrawals.length)}
          subtitle="All withdrawal requests"
          icon={<Wallet size={21} />}
          iconColor="bg-[#FFF0EC] text-[#D64E3D]"
        />

        <StatCard
          title="Pending Requests"
          value={String(pendingItems.length)}
          subtitle={money(pendingAmount) + " awaiting processing"}
          icon={<Clock3 size={21} />}
          iconColor="bg-amber-50 text-amber-600"
        />

        <StatCard
          title="Approved Requests"
          value={String(approvedItems.length)}
          subtitle="Ready for payment"
          icon={<CheckCircle2 size={21} />}
          iconColor="bg-blue-50 text-blue-600"
        />

        <StatCard
          title="Total Paid"
          value={money(paidAmount)}
          subtitle={`${paidItems.length} completed payments`}
          icon={<Banknote size={21} />}
          iconColor="bg-emerald-50 text-emerald-600"
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-gray-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-semibold text-gray-900">
              Withdrawal Requests
            </h2>
            <p className="mt-1 text-xs text-gray-400">
              {filteredWithdrawals.length} requests found
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search withdrawal, user..."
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
              <option value="paid">Paid</option>
              <option value="rejected">Rejected</option>
            </select>

            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-[#D64E3D]"
            >
              <option value="all">All Methods</option>
              <option value="bKash">bKash</option>
              <option value="Nagad">Nagad</option>
              <option value="Rocket">Rocket</option>
              <option value="Bank Transfer">Bank Transfer</option>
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

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left">
            <thead className="bg-gray-50/80">
              <tr className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                <th className="px-6 py-4">Withdrawal</th>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Payment Account</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Payable</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {filteredWithdrawals.map((item) => (
                <tr
                  key={item.id}
                  className="transition hover:bg-gray-50/70"
                >
                  <td className="px-6 py-4">
                    <p className="font-semibold text-gray-800">
                      {item.withdrawalNumber}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      {new Date(item.createdAt).toLocaleDateString("en-GB")}
                    </p>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF0EC] text-xs font-bold text-[#D64E3D]">
                        {item.userName
                          .split(" ")
                          .map((word) => word[0])
                          .slice(0, 2)
                          .join("")}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-800">
                          {item.userName}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          {item.userPhone}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <p className="text-sm font-semibold text-gray-700">
                      {item.paymentMethod}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      {item.accountNumber}
                    </p>
                  </td>

                  <td className="px-6 py-4">
                    <p className="text-sm font-semibold text-gray-800">
                      {money(item.amount)}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      Fee: {money(item.charge)}
                    </p>
                  </td>

                  <td className="px-6 py-4">
                    <p className="font-bold text-gray-900">
                      {money(item.payableAmount)}
                    </p>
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
                          onClick={() => openDetails(item)}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-gray-600 hover:bg-gray-50"
                        >
                          <Eye size={15} />
                          View Details
                        </button>

                        {item.status === "pending" && (
                          <>
                            <button
                              onClick={() => {
                                setMenuId(null);
                                approveWithdrawal(item);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-emerald-600 hover:bg-emerald-50"
                            >
                              <Check size={15} />
                              Approve
                            </button>

                            <button
                              onClick={() => {
                                openDetails(item);
                                setActionModal("reject");
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-red-500 hover:bg-red-50"
                            >
                              <X size={15} />
                              Reject
                            </button>
                          </>
                        )}

                        {item.status === "approved" && (
                          <button
                            onClick={() => {
                              openDetails(item);
                              setActionModal("pay");
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-emerald-600 hover:bg-emerald-50"
                          >
                            <Banknote size={15} />
                            Mark as Paid
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}

              {filteredWithdrawals.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
                      <Wallet size={22} />
                    </div>
                    <p className="mt-3 font-semibold text-gray-700">
                      No withdrawals found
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

        <div className="flex flex-col gap-2 border-t border-gray-100 px-6 py-4 text-xs text-gray-400 sm:flex-row sm:justify-between">
          <span>
            Showing {filteredWithdrawals.length} of {withdrawals.length} requests
          </span>
          <span>Withdrawal Management</span>
        </div>
      </div>

      {/* Details Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-[2px]">
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Withdrawal Details
                </h2>
                <p className="mt-1 text-xs text-gray-400">
                  {selected.withdrawalNumber}
                </p>
              </div>

              <button
                onClick={() => {
                  setSelected(null);
                  setActionModal(null);
                }}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <X size={19} />
              </button>
            </div>

            <div className="space-y-5 p-6">
              {/* Amount summary */}
              <div className="flex flex-col justify-between gap-3 rounded-xl bg-[#FFF5F2] p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-medium text-gray-500">
                    Payable Amount
                  </p>
                  <h3 className="mt-2 text-3xl font-bold text-[#D64E3D]">
                    {money(selected.payableAmount)}
                  </h3>
                  <p className="mt-1 text-xs text-gray-400">
                    Requested: {money(selected.amount)}
                  </p>
                </div>
                <StatusBadge status={selected.status} />
              </div>

              {/* User information */}
              <div>
                <h3 className="mb-3 font-semibold text-gray-800">
                  User Information
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <DetailBox
                    icon={<UserRound size={17} />}
                    label="User Name"
                    value={selected.userName}
                  />
                  <DetailBox
                    icon={<Wallet size={17} />}
                    label="User ID"
                    value={selected.userId}
                  />
                  <DetailBox
                    icon={<CreditCard size={17} />}
                    label="Phone"
                    value={selected.userPhone}
                  />
                  <DetailBox
                    icon={<CalendarDays size={17} />}
                    label="Requested At"
                    value={new Date(selected.createdAt).toLocaleString("en-GB")}
                  />
                </div>
              </div>

              {/* Account information */}
              <div className="rounded-xl border border-gray-100 p-4">
                <h3 className="mb-3 font-semibold text-gray-800">
                  Payment Account
                </h3>

                <div className="space-y-3 text-sm">
                  <AmountRow
                    label="Payment Method"
                    value={selected.paymentMethod}
                  />
                  <AmountRow
                    label="Account Name"
                    value={selected.accountName ?? "Not provided"}
                  />
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-gray-500">Account Number</span>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-800">
                        {selected.accountNumber}
                      </span>
                      <button
                        onClick={() => copyText(selected.accountNumber)}
                        className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100"
                        title="Copy account number"
                      >
                        <Copy size={14} />
                      </button>
                    </div>
                  </div>
                  <AmountRow
                    label="Transaction Reference"
                    value={selected.transactionReference ?? "Not paid yet"}
                  />
                </div>
              </div>

              {/* Calculation */}
              <div className="rounded-xl border border-gray-100 p-4">
                <h3 className="mb-4 font-semibold text-gray-800">
                  Withdrawal Calculation
                </h3>
                <div className="space-y-3 text-sm">
                  <AmountRow
                    label="Requested Amount"
                    value={money(selected.amount)}
                  />
                  <AmountRow
                    label="Withdrawal Charge"
                    value={money(selected.charge)}
                  />
                  <div className="border-t border-dashed border-gray-200 pt-3">
                    <AmountRow
                      label="Payable Amount"
                      value={money(selected.payableAmount)}
                      strong
                    />
                  </div>
                </div>
              </div>

              {/* Approval */}
              <div className="rounded-xl border border-gray-100 p-4">
                <h3 className="mb-3 font-semibold text-gray-800">
                  Processing Information
                </h3>
                <div className="space-y-3 text-sm">
                  <AmountRow
                    label="Approved By"
                    value={selected.approvedBy ?? "Not processed"}
                  />
                  <AmountRow
                    label="Approved At"
                    value={
                      selected.approvedAt
                        ? new Date(selected.approvedAt).toLocaleString("en-GB")
                        : "Not available"
                    }
                  />
                  <AmountRow
                    label="Paid At"
                    value={
                      selected.paidAt
                        ? new Date(selected.paidAt).toLocaleString("en-GB")
                        : "Not paid"
                    }
                  />
                </div>

                {selected.rejectionReason && (
                  <div className="mt-4 rounded-lg bg-red-50 p-3">
                    <p className="text-xs font-semibold text-red-600">
                      Rejection Reason
                    </p>
                    <p className="mt-1 text-sm text-red-700">
                      {selected.rejectionReason}
                    </p>
                  </div>
                )}
              </div>

              {/* Reject form */}
              {actionModal === "reject" && selected.status === "pending" && (
                <div className="rounded-xl border border-red-100 bg-red-50/50 p-4">
                  <label className="mb-2 block text-sm font-semibold text-gray-800">
                    Rejection Reason *
                  </label>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    rows={3}
                    placeholder="Enter why this withdrawal is rejected..."
                    className="w-full resize-none rounded-xl border border-gray-200 bg-white p-3 text-sm outline-none focus:border-red-400"
                  />
                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      onClick={() => setActionModal(null)}
                      className="rounded-lg px-4 py-2 text-sm text-gray-500 hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={rejectWithdrawal}
                      className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600"
                    >
                      Confirm Reject
                    </button>
                  </div>
                </div>
              )}

              {/* Payment form */}
              {actionModal === "pay" && selected.status === "approved" && (
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                  <label className="mb-2 block text-sm font-semibold text-gray-800">
                    Transaction Reference *
                  </label>
                  <input
                    value={transactionReference}
                    onChange={(e) =>
                      setTransactionReference(e.target.value)
                    }
                    placeholder="Enter payment transaction ID"
                    className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-emerald-400"
                  />
                  <p className="mt-2 text-xs text-gray-400">
                    Enter the reference received after sending the payment.
                  </p>
                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      onClick={() => setActionModal(null)}
                      className="rounded-lg px-4 py-2 text-sm text-gray-500 hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={payWithdrawal}
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      Confirm Payment
                    </button>
                  </div>
                </div>
              )}

              {/* Main actions */}
              {!actionModal && selected.status === "pending" && (
                <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
                  <button
                    onClick={() => setActionModal("reject")}
                    className="rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-500 hover:bg-red-50"
                  >
                    Reject Request
                  </button>
                  <button
                    onClick={() => approveWithdrawal(selected)}
                    className="rounded-xl bg-[#D64E3D] px-5 py-3 text-sm font-semibold text-white hover:bg-[#bd4031]"
                  >
                    Approve Request
                  </button>
                </div>
              )}

              {!actionModal && selected.status === "approved" && (
                <div className="border-t border-gray-100 pt-5">
                  <button
                    onClick={() => setActionModal("pay")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
                  >
                    <Banknote size={17} />
                    Mark as Paid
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

function DetailBox({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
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
        <p className="mt-1 break-words text-sm font-semibold text-gray-800">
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
      <span className={strong ? "font-semibold text-gray-900" : "text-gray-500"}>
        {label}
      </span>
      <span className={strong ? "font-bold text-[#D64E3D]" : "font-medium text-gray-800"}>
        {value}
      </span>
    </div>
  );
}
