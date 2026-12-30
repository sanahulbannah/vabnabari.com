"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import {
  ArrowLeft,
  CalendarDays,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Save,
  ShieldCheck,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

type Profile = {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  joinedAt: string | null;
};

type OrderItem = {
  id: string;
  productName: string;
  unitName: string;
  quantity: string | number;
  totalPrice: string | number;
};

type CustomerOrder = {
  id: string;
  orderNumber: string;
  grandTotal: string | number;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
  orderItemByOrderId: OrderItem[];
  paymentByOrderId: { paymentMethod: string; status: string }[];
};

const statusBadge = (status: string) => {
  switch (status?.toLowerCase()) {
    case "delivered":
    case "paid":
      return "bg-emerald-50 text-emerald-700";
    case "confirmed":
    case "processing":
    case "shipped":
      return "bg-blue-50 text-blue-700";
    case "cancelled":
    case "failed":
      return "bg-red-50 text-red-600";
    default:
      return "bg-amber-50 text-amber-700";
  }
};

export default function CustomerProfilePage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    address: "",
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [changingPassword, setChangingPassword] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [meRes, ordersRes] = await Promise.all([
        fetch(`${API_URL}/me`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }),
        fetch(`${API_URL}/me/orders`, {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }),
      ]);

      if (meRes.status === 401) {
        router.replace("/login");
        return;
      }

      const meResult = await meRes.json();
      if (!meRes.ok || !meResult.user) {
        throw new Error(meResult.message || "প্রোফাইল লোড করা যায়নি");
      }

      const userData: Profile = {
        id: meResult.user.id,
        name: meResult.user.name || "",
        email: meResult.user.email || "",
        phone: meResult.user.phone || "",
        address: meResult.user.address || "",
        joinedAt: meResult.user.joinedAt || null,
      };

      setProfile(userData);
      setFormData({
        name: userData.name,
        phone: userData.phone,
        address: userData.address,
      });

      if (ordersRes.ok) {
        const ordersResult = await ordersRes.json();
        setOrders(Array.isArray(ordersResult.data) ? ordersResult.data : []);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "প্রোফাইল লোড করতে সমস্যা হয়েছে",
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveProfile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;

    const name = formData.name.trim();
    const phone = formData.phone.trim();
    const address = formData.address.trim();

    if (name.length < 2) {
      toast.error("কমপক্ষে ২ অক্ষরের নাম লিখুন");
      return;
    }

    if (phone.length < 6) {
      toast.error("সঠিক মোবাইল নম্বর লিখুন");
      return;
    }

    try {
      setSaving(true);
      const res = await fetch(`${API_URL}/me`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, address }),
      });

      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(result.message || "প্রোফাইল আপডেট করা যায়নি");
      }

      setProfile((prev) =>
        prev
          ? {
              ...prev,
              name: result.user?.name ?? name,
              phone: result.user?.phone ?? phone,
              address: result.user?.address ?? address,
            }
          : prev,
      );
      setEditing(false);
      toast.success("প্রোফাইল সফলভাবে আপডেট হয়েছে");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "প্রোফাইল আপডেট করা যায়নি",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (changingPassword) return;

    if (passwordForm.newPassword.length < 8) {
      toast.error("নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে");
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error("নতুন পাসওয়ার্ড দুটি মিলছে না");
      return;
    }

    try {
      setChangingPassword(true);
      const res = await fetch(`${API_URL}/me/password`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });

      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(result.message || "পাসওয়ার্ড পরিবর্তন করা যায়নি");
      }

      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      toast.success("পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "পাসওয়ার্ড পরিবর্তন করা যায়নি",
      );
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = async () => {
    await authClient.signOut();
    router.push("/login");
    router.refresh();
  };

  const formatDate = (date?: string | null) => {
    if (!date) return "Not provided";
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "Not provided";
    return parsed.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fff5f2]">
        <div className="flex items-center gap-2 text-sm font-medium text-[#d64e3d]">
          <Loader2 size={20} className="animate-spin" />
          প্রোফাইল লোড হচ্ছে...
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fff5f2] p-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
          <p className="font-semibold text-gray-800">
            {error || "প্রোফাইল পাওয়া যায়নি"}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              onClick={loadData}
              className="rounded-lg bg-[#d64e3d] px-4 py-2 text-sm font-medium text-white"
            >
              আবার চেষ্টা করুন
            </button>
            <Link
              href="/"
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700"
            >
              হোম
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fff5f2] p-4 md:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">আমার প্রোফাইল</h1>
            <p className="mt-1 text-sm text-gray-500">
              ব্যক্তিগত তথ্য, পাসওয়ার্ড ও আপনার অর্ডারগুলো দেখুন
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:border-[#d64e3d] hover:text-[#d64e3d]"
            >
              <ArrowLeft size={16} />
              হোম
            </Link>

            <button
              onClick={handleLogout}
              className="flex shrink-0 items-center gap-2 rounded-lg bg-[#d64e3d] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#bd4031]"
            >
              <LogOut size={16} />
              লগ আউট
            </button>
          </div>
        </div>

        {/* Profile Card */}
        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
          <div className="h-24 bg-[#d64e3d]" />

          <div className="px-5 pb-7 md:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="-mt-11 flex items-end gap-4">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-4 border-white bg-[#fff5f2] text-2xl font-bold text-[#d64e3d]">
                  {profile.name ? (
                    profile.name.charAt(0).toUpperCase()
                  ) : (
                    <UserRound size={36} />
                  )}
                </div>

                <div className="pb-1">
                  <h2 className="text-xl font-bold text-gray-900">
                    {profile.name || "Customer"}
                  </h2>
                  <div className="mt-1 flex items-center gap-1.5 text-sm text-[#d64e3d]">
                    <ShieldCheck size={15} />
                    Customer Account
                  </div>
                </div>
              </div>

              {!editing && (
                <button
                  onClick={() => {
                    setFormData({
                      name: profile.name,
                      phone: profile.phone,
                      address: profile.address,
                    });
                    setEditing(true);
                  }}
                  className="mb-1 flex items-center gap-2 rounded-lg border border-[#d64e3d] px-4 py-2 text-sm font-medium text-[#d64e3d] transition hover:bg-[#fff5f2]"
                >
                  <Pencil size={15} />
                  প্রোফাইল এডিট
                </button>
              )}
            </div>

            <div className="mt-8 border-t border-gray-100 pt-6">
              {editing ? (
                <form
                  onSubmit={handleSaveProfile}
                  className="grid gap-5 sm:grid-cols-2"
                >
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      পুরো নাম
                    </label>
                    <input
                      value={formData.name}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      required
                      minLength={2}
                      className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#d64e3d]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      ইমেইল (পরিবর্তনযোগ্য নয়)
                    </label>
                    <input
                      value={profile.email}
                      disabled
                      className="w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-500"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      মোবাইল নম্বর
                    </label>
                    <input
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          phone: e.target.value,
                        }))
                      }
                      required
                      className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#d64e3d]"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      ঠিকানা
                    </label>
                    <textarea
                      value={formData.address}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          address: e.target.value,
                        }))
                      }
                      rows={3}
                      placeholder="আপনার ঠিকানা লিখুন"
                      className="w-full resize-none rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#d64e3d]"
                    />
                  </div>

                  <div className="flex flex-wrap gap-3 sm:col-span-2">
                    <button
                      type="submit"
                      disabled={saving}
                      className="flex items-center gap-2 rounded-lg bg-[#d64e3d] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#bd4031] disabled:opacity-60"
                    >
                      <Save size={16} />
                      {saving ? "সেভ হচ্ছে..." : "সেভ করুন"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditing(false)}
                      className="flex items-center gap-2 rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
                    >
                      <X size={16} />
                      বাতিল
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {[
                    { label: "পুরো নাম", value: profile.name, icon: UserRound },
                    { label: "ইমেইল", value: profile.email, icon: Mail },
                    {
                      label: "মোবাইল নম্বর",
                      value: profile.phone,
                      icon: Phone,
                    },
                    { label: "ঠিকানা", value: profile.address, icon: MapPin },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className="rounded-lg border border-gray-100 p-4"
                      >
                        <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
                          <Icon size={16} className="text-[#d64e3d]" />
                          {item.label}
                        </div>
                        <p className="break-words text-sm font-semibold text-gray-800">
                          {item.value || "দেওয়া হয়নি"}
                        </p>
                      </div>
                    );
                  })}

                  <div className="rounded-lg border border-gray-100 p-4 sm:col-span-2">
                    <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
                      <CalendarDays size={16} className="text-[#d64e3d]" />
                      যোগদানের তারিখ
                    </div>
                    <p className="text-sm font-semibold text-gray-800">
                      {formatDate(profile.joinedAt)}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Orders */}
        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-100 p-5 md:px-7">
            <div className="flex items-center gap-2">
              <ShoppingBag size={20} className="text-[#d64e3d]" />
              <h3 className="font-semibold text-gray-900">আমার অর্ডারসমূহ</h3>
              <span className="rounded-full bg-[#fff5f2] px-2.5 py-0.5 text-xs font-semibold text-[#d64e3d]">
                {orders.length}
              </span>
            </div>
          </div>

          {orders.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-gray-500">
                আপনার এখনো কোনো অর্ডার নেই।
              </p>
              <Link
                href="/shop"
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#d64e3d] px-4 py-2 text-sm font-medium text-white hover:bg-[#bd4031]"
              >
                কেনাকাটা শুরু করুন
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-6 py-3 font-medium">অর্ডার নম্বর</th>
                    <th className="px-6 py-3 font-medium">পণ্য</th>
                    <th className="px-6 py-3 font-medium">মোট</th>
                    <th className="px-6 py-3 font-medium">অর্ডার স্ট্যাটাস</th>
                    <th className="px-6 py-3 font-medium">পেমেন্ট</th>
                    <th className="px-6 py-3 font-medium">তারিখ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td className="px-6 py-4 font-semibold text-[#d64e3d]">
                        {order.orderNumber}
                      </td>
                      <td className="px-6 py-4 text-gray-700">
                        {order.orderItemByOrderId.length} টি পণ্য
                      </td>
                      <td className="px-6 py-4 font-semibold text-gray-900">
                        ৳{Number(order.grandTotal).toLocaleString("en-BD")}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusBadge(order.orderStatus)}`}
                        >
                          {order.orderStatus}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusBadge(order.paymentStatus)}`}
                        >
                          {order.paymentStatus}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-500">
                        {formatDate(order.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Password Change */}
        <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-5 flex items-center gap-2">
            <Lock size={19} className="text-[#d64e3d]" />
            <h3 className="font-semibold text-gray-900">
              পাসওয়ার্ড পরিবর্তন করুন
            </h3>
          </div>

          <form
            onSubmit={handleChangePassword}
            className="grid gap-4 sm:grid-cols-3"
          >
            <input
              type="password"
              required
              placeholder="বর্তমান পাসওয়ার্ড"
              value={passwordForm.currentPassword}
              onChange={(e) =>
                setPasswordForm((prev) => ({
                  ...prev,
                  currentPassword: e.target.value,
                }))
              }
              className="rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#d64e3d]"
            />

            <input
              type="password"
              required
              minLength={8}
              placeholder="নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)"
              value={passwordForm.newPassword}
              onChange={(e) =>
                setPasswordForm((prev) => ({
                  ...prev,
                  newPassword: e.target.value,
                }))
              }
              className="rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#d64e3d]"
            />

            <input
              type="password"
              required
              minLength={8}
              placeholder="নতুন পাসওয়ার্ড আবার লিখুন"
              value={passwordForm.confirmPassword}
              onChange={(e) =>
                setPasswordForm((prev) => ({
                  ...prev,
                  confirmPassword: e.target.value,
                }))
              }
              className="rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#d64e3d]"
            />

            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={changingPassword}
                className="rounded-lg bg-[#d64e3d] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#bd4031] disabled:opacity-60"
              >
                {changingPassword ? "আপডেট হচ্ছে..." : "পাসওয়ার্ড আপডেট করুন"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
