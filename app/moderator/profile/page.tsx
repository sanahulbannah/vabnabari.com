"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  UserRound,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  ShieldCheck,
  Loader2,
  Users,
  ShoppingBag,
  Wallet,
  Copy,
  Gift,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

type Profile = {
  id?: string;
  name?: string;
  email?: string | null;
  phone?: string | null;
  avatar?: string | null;
  address?: string | null;
  referralCode?: string | null;
  createdAt?: string;
  status?: string;
};

type Order = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  grandTotal: string | number;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
  referralCode: string | null;
};

type Commission = {
  id: string;
  orderId: string;
  orderNumber?: string;
  moderatorPhone?: string;
  commissionAmount: string | number;
  adjustmentAmount?: string | number;
  status: string;
  createdAt: string;
};

async function fetchJSON(url: string) {
  const response = await fetch(url, {
    method: "GET",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  const responseText = await response.text();

  if (!responseText) {
    throw new Error(
      `${url} থেকে empty response এসেছে। Status: ${response.status}`,
    );
  }

  let result;

  try {
    result = JSON.parse(responseText);
  } catch {
    console.error("Invalid JSON response:", url, responseText);

    throw new Error(`${url} থেকে valid JSON response পাওয়া যায়নি`);
  }

  if (!response.ok) {
    throw new Error(
      result.message || `Request failed. Status: ${response.status}`,
    );
  }

  return result;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getArray(data: any): any[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.members)) return data.data.members;
  if (Array.isArray(data?.members)) return data.members;

  return [];
}

export default function ModeratorProfilePage() {
  const [user, setUser] = useState<Profile | null>(null);
  const [referralOrders, setReferralOrders] = useState<Order[]>([]);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [referralCode, setReferralCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const getProfile = async () => {
      try {
        const summaryResult = await fetchJSON(`${API_URL}/moderator/summary`);
        const summary = summaryResult?.data;

        if (!summary?.member) {
          throw new Error("Moderator profile পাওয়া যায়নি");
        }

        const member: Profile = summary.member;
        setUser(member);
        setReferralCode(member.referralCode || "");
        setReferralOrders(getArray(summary.orders));
        setCommissions(getArray(summary.commissions));
      } catch (error) {
        console.error("Profile API Error:", error);

        setError(
          error instanceof Error ? error.message : "Something went wrong",
        );
      } finally {
        setLoading(false);
      }
    };

    getProfile();
  }, []);

  const formatDate = (date?: string) => {
    if (!date) return "Not provided";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not provided";
    }

    return parsedDate.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const formatMoney = (amount: string | number) => {
    return `৳${Number(amount || 0).toLocaleString("en-BD")}`;
  };

  const getStatusStyle = (status: string) => {
    switch (status?.toLowerCase()) {
      case "approved":
      case "delivered":
      case "paid":
        return "bg-green-50 text-green-700";

      case "pending":
      case "confirmed":
        return "bg-yellow-50 text-yellow-700";

      case "rejected":
      case "cancelled":
        return "bg-red-50 text-red-600";

      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  const getCommissionAmount = (item: Commission) => {
    return (
      Number(item.commissionAmount || 0) + Number(item.adjustmentAmount || 0)
    );
  };

  // Approved + Pending = Total Commission
  const totalCommission = commissions
    .filter((item) => item.status?.toLowerCase() !== "rejected")
    .reduce((total, item) => total + getCommissionAmount(item), 0);

  // Approved = Paid Commission
  const paidCommission = commissions
    .filter((item) => item.status?.toLowerCase() === "approved")
    .reduce((total, item) => total + getCommissionAmount(item), 0);

  // Pending = Due Commission
  const dueCommission = commissions
    .filter((item) => item.status?.toLowerCase() === "pending")
    .reduce((total, item) => total + getCommissionAmount(item), 0);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(referralCode);
      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      setError("Referral code copy করা যায়নি");
    }
  };

  const profileItems = [
    {
      label: "Full Name",
      value: user?.name,
      icon: UserRound,
    },
    {
      label: "Email Address",
      value: user?.email,
      icon: Mail,
    },
    {
      label: "Phone Number",
      value: user?.phone,
      icon: Phone,
    },
    {
      label: "Address",
      value: user?.address,
      icon: MapPin,
    },
    {
      label: "Member Since",
      value: formatDate(user?.createdAt),
      icon: CalendarDays,
    },
  ];

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fff5f2]">
        <Loader2 className="animate-spin text-[#d64e3d]" size={35} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fff5f2] p-5">
        <div className="w-full max-w-md rounded-xl bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
            <ShieldCheck className="text-red-500" size={28} />
          </div>

          <h2 className="text-lg font-semibold text-gray-900">
            Profile Load Failed
          </h2>

          <p className="mt-2 break-words text-sm text-red-500">{error}</p>

          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#d64e3d] px-5 py-2.5 text-sm text-white transition hover:bg-[#bd4031]"
          >
            <ArrowLeft size={16} />
            Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fff5f2] p-4 md:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>

            <p className="mt-1 text-sm text-gray-500">
              Your personal and referral information
            </p>
          </div>

          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 rounded-lg bg-[#d64e3d] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#bd4031]"
          >
            <ArrowLeft size={17} />
            Home
          </Link>
        </div>

        {/* Profile Information */}
        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
          <div className="h-28 bg-[#d64e3d]" />

          <div className="px-5 pb-7 md:px-8">
            <div className="-mt-12 flex items-end gap-4">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-[#fff5f2]">
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name || "Moderator"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <UserRound size={42} className="text-[#d64e3d]" />
                )}
              </div>

              <div className="pb-2">
                <h2 className="text-xl font-bold text-gray-900">
                  {user?.name || "Moderator"}
                </h2>

                <div className="mt-1 flex items-center gap-1.5 text-sm text-[#d64e3d]">
                  <ShieldCheck size={16} />
                  Moderator
                </div>
              </div>
            </div>

            {/* Personal Information */}
            <div className="mt-8 border-t border-gray-100 pt-6">
              <h3 className="mb-5 text-base font-semibold text-gray-900">
                Personal Information
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                {profileItems.map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      key={item.label}
                      className="rounded-lg border border-gray-100 p-4"
                    >
                      <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
                        <Icon size={17} className="text-[#d64e3d]" />
                        {item.label}
                      </div>

                      <p className="break-words text-sm font-semibold text-gray-800">
                        {item.value || "Not provided"}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Referral Information */}
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-5 flex items-center gap-2">
            <Gift className="text-[#d64e3d]" size={21} />

            <h3 className="font-semibold text-gray-900">
              Referral Information
            </h3>
          </div>

          <div className="rounded-lg border border-dashed border-[#d64e3d]/40 bg-[#fff5f2] p-5">
            <p className="text-sm text-gray-500">Your Referral Code</p>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-bold tracking-wider text-[#d64e3d]">
                {referralCode || "Not available"}
              </h2>

              {referralCode && (
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50"
                >
                  <Copy size={15} />
                  {copied ? "Copied!" : "Copy Code"}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Commission Summary */}
        <div className="grid gap-4 sm:grid-cols-3">
          {/* Referral Orders */}
          <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <ShoppingBag size={18} className="text-[#d64e3d]" />
              Referral Orders
            </div>

            <h2 className="mt-3 text-2xl font-bold text-gray-900">
              {referralOrders.length}
            </h2>
          </div>

          {/* Total Commission */}
          <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Wallet size={18} className="text-green-600" />
              Total Commission
            </div>

            <h2 className="mt-3 text-2xl font-bold text-gray-900">
              {formatMoney(totalCommission)}
            </h2>
          </div>

          {/* Due Commission */}
          <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Wallet size={18} className="text-yellow-600" />
              Due Commission
            </div>

            <h2 className="mt-3 text-2xl font-bold text-gray-900">
              {formatMoney(dueCommission)}
            </h2>

            <p className="mt-1 text-xs text-gray-400">
              Paid: {formatMoney(paidCommission)}
            </p>
          </div>
        </div>

        {/* Referral Orders */}
        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 p-5 md:px-6">
            <div className="flex items-center gap-2">
              <Users size={20} className="text-[#d64e3d]" />

              <h3 className="font-semibold text-gray-900">Referral Orders</h3>

              <span className="rounded-full bg-[#fff5f2] px-2.5 py-1 text-xs font-semibold text-[#d64e3d]">
                {referralOrders.length}
              </span>
            </div>
          </div>

          {referralOrders.length === 0 ? (
            <p className="p-8 text-center text-sm text-gray-500">
              No referral orders found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Order</th>

                    <th className="px-5 py-3 font-medium">Customer</th>

                    <th className="px-5 py-3 font-medium">Amount</th>

                    <th className="px-5 py-3 font-medium">Status</th>

                    <th className="px-5 py-3 font-medium">Date</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {referralOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="px-5 py-4 font-semibold text-gray-800">
                        {order.orderNumber}
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-gray-800">
                          {order.customerName}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          {order.customerPhone}
                        </p>
                      </td>

                      <td className="px-5 py-4 font-semibold text-gray-800">
                        {formatMoney(order.grandTotal)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${getStatusStyle(order.orderStatus)}`}
                        >
                          {order.orderStatus}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-gray-500">
                        {formatDate(order.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Commission History */}
        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 p-5 md:px-6">
            <div className="flex items-center gap-2">
              <Wallet size={20} className="text-[#d64e3d]" />

              <h3 className="font-semibold text-gray-900">
                Commission History
              </h3>

              <span className="rounded-full bg-[#fff5f2] px-2.5 py-1 text-xs font-semibold text-[#d64e3d]">
                {commissions.length}
              </span>
            </div>
          </div>

          {commissions.length === 0 ? (
            <p className="p-8 text-center text-sm text-gray-500">
              No commission records found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Order ID</th>

                    <th className="px-5 py-3 font-medium">Commission</th>

                    <th className="px-5 py-3 font-medium">Status</th>

                    <th className="px-5 py-3 font-medium">Date</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {commissions.map((commission) => (
                    <tr key={commission.id}>
                      <td className="px-5 py-4 font-medium text-gray-800">
                        {commission.orderNumber || commission.orderId}
                      </td>

                      <td className="px-5 py-4 font-semibold text-gray-800">
                        {formatMoney(getCommissionAmount(commission))}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${getStatusStyle(commission.status)}`}
                        >
                          {commission.status}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-gray-500">
                        {formatDate(commission.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
