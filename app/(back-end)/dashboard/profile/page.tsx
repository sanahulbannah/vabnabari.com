"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ShieldCheck,
  Camera,
  Pencil,
  Mail,
  Phone,
  MapPin,
  CalendarDays,
  Clock,
  LockKeyhole,
  Shield,
  KeyRound,
  Activity,
  CheckCircle2,
  X,
  Eye,
  EyeOff,
  Save,
  UserRound,
  Monitor,
  Smartphone,
  LogOut,
  BadgeCheck,
} from "lucide-react";

const profileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  email: z.string().email("Enter a valid email address."),
  phone: z.string().min(6, "Enter a valid phone number."),
  address: z.string().optional(),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(6, "Enter your current password."),
    newPassword: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type ProfileForm = z.infer<typeof profileSchema>;
type PasswordForm = z.infer<typeof passwordSchema>;

const initialProfile = {
  name: "",
  email: "",
  phone: "",
  address: "",
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

const activities = [
  {
    title: "Profile information updated",
    detail: "Personal information was updated.",
    time: "Today, 10:30 AM",
    icon: UserRound,
  },
  {
    title: "Password changed",
    detail: "Your account password was changed.",
    time: "Yesterday, 04:15 PM",
    icon: LockKeyhole,
  },
  {
    title: "New login detected",
    detail: "Logged in from Chrome on Windows.",
    time: "Dec 22, 2026 · 09:20 AM",
    icon: Monitor,
  },
];

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#D64E3D] focus:ring-2 focus:ring-[#D64E3D]/10";

export default function SuperAdminProfilePage() {
  const [profile, setProfile] = useState(initialProfile);
  const [editing, setEditing] = useState(false);
  const [passwordModal, setPasswordModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState("");
  const [roles, setRoles] = useState<string[]>([]);
  const roleLabel = roles.length > 0 ? roles.join(" / ") : "Loading...";
  const initials = profile.name
    ? profile.name
        .split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "A";

  useEffect(() => {
    void fetch(`${API_URL}/me`, { credentials: "include" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load profile");
        const result = await response.json();
        setProfile((current) => ({
          ...current,
          name: result.user.name,
          email: result.user.email,
          phone: result.user.phone,
        }));
        setRoles(result.user.roles ?? []);
        profileForm.reset({
          name: result.user.name,
          email: result.user.email,
          phone: result.user.phone,
          address: result.user.address ?? "",
        });
      })
      .catch(() => toast("Could not load your profile."));
  }, []);

  const profileForm = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: profile,
  });

  const passwordForm = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  function toast(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2500);
  }

  async function saveProfile(values: ProfileForm) {
    const response = await fetch(`${API_URL}/me`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: values.name,
        phone: values.phone,
        address: values.address,
      }),
    });
    const result = await response.json();
    if (!response.ok) {
      toast(result.message || "Profile update failed.");
      return;
    }
    setProfile((current) => ({ ...current, ...values, ...result.user }));
    setEditing(false);
    toast("Profile updated successfully.");
  }

  async function savePassword(values: PasswordForm) {
    const response = await fetch(`${API_URL}/me/password`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const result = await response.json();
    if (!response.ok) {
      toast(result.message || "Password update failed.");
      return;
    }
    setPasswordModal(false);
    passwordForm.reset();
    toast("Password updated successfully.");
  }

  function cancelEdit() {
    profileForm.reset(profile);
    setEditing(false);
  }

  return (
    <div className="min-h-screen space-y-6 bg-[#F8F9FB] p-4 text-gray-900 sm:p-6">
      {/* Page Header */}
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
          <UserRound size={16} />
          Account
          <span>/</span>
          <span className="text-gray-800">My Profile</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight">My Profile</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your personal information and account security.
        </p>
      </div>

      {/* Profile Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-[#171717] shadow-sm">
        <div className="absolute -right-12 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />
        <div className="absolute -bottom-32 right-48 h-64 w-64 rounded-full bg-[#D64E3D]/20 blur-3xl" />

        <div className="relative flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="relative mx-auto sm:mx-0">
            <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-3xl border-4 border-white/15 bg-[#FFF1ED] text-4xl font-bold text-[#D64E3D]">
              {initials}
            </div>
            <button
              type="button"
              title="Change profile photo"
              onClick={() =>
                toast("Connect image upload to enable profile photo changes.")
              }
              className="absolute -bottom-2 -right-2 rounded-xl border-2 border-[#171717] bg-[#D64E3D] p-2 text-white hover:bg-[#bd4032]"
            >
              <Camera size={16} />
            </button>
          </div>

          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h2 className="text-2xl font-bold text-white">{profile.name}</h2>
              <span className="flex items-center gap-1 rounded-full bg-[#D64E3D]/20 px-3 py-1 text-xs font-semibold text-[#FF9B8D]">
                <BadgeCheck size={14} /> {roleLabel}
              </span>
            </div>
            <p className="mt-2 text-sm text-gray-400">{profile.email}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-4 text-xs text-gray-400 sm:justify-start">
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={15} className="text-green-400" /> Verified
                Account
              </span>
              <span className="flex items-center gap-1.5">
                <CalendarDays size={15} /> Joined account
              </span>
            </div>
          </div>

          <button
            onClick={() => {
              profileForm.reset(profile);
              setEditing(true);
            }}
            className="flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-gray-900 transition hover:bg-gray-100"
          >
            <Pencil size={16} /> Edit Profile
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            label: "Account Role",
            value: roleLabel,
            desc: "Assigned dashboard access",
            icon: ShieldCheck,
            color: "bg-orange-50 text-[#D64E3D]",
          },
          {
            label: "Account Status",
            value: "Active",
            desc: "Your account is active",
            icon: CheckCircle2,
            color: "bg-green-50 text-green-600",
          },
          {
            label: "Security",
            value: "Protected",
            desc: "Password protected account",
            icon: LockKeyhole,
            color: "bg-blue-50 text-blue-600",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center gap-4">
              <div className={`rounded-xl p-3 ${item.color}`}>
                <item.icon size={22} />
              </div>
              <div>
                <p className="text-xs text-gray-500">{item.label}</p>
                <p className="mt-1 font-bold">{item.value}</p>
                <p className="mt-1 text-xs text-gray-400">{item.desc}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Personal Information */}
        <div className="space-y-6 xl:col-span-2">
          <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-5">
              <div>
                <h3 className="font-bold">Personal Information</h3>
                <p className="mt-1 text-xs text-gray-500">
                  Your basic account information.
                </p>
              </div>
              {!editing && (
                <button
                  onClick={() => {
                    profileForm.reset(profile);
                    setEditing(true);
                  }}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#D64E3D] hover:bg-[#FFF1ED]"
                >
                  <Pencil size={15} /> Edit
                </button>
              )}
            </div>

            <form
              onSubmit={profileForm.handleSubmit(saveProfile)}
              className="space-y-5 p-5"
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Full Name
                  </label>
                  <input
                    {...profileForm.register("name")}
                    disabled={!editing}
                    className={`${inputClass} disabled:bg-gray-50 disabled:text-gray-600`}
                  />
                  {profileForm.formState.errors.name && (
                    <p className="mt-1 text-xs text-red-500">
                      {profileForm.formState.errors.name.message}
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Email Address
                  </label>
                  <input
                    {...profileForm.register("email")}
                    disabled
                    className={`${inputClass} disabled:bg-gray-50 disabled:text-gray-600`}
                  />
                  <p className="mt-1 text-xs text-gray-400">
                    Admin email is controlled by backend/.env.
                  </p>
                  {profileForm.formState.errors.email && (
                    <p className="mt-1 text-xs text-red-500">
                      {profileForm.formState.errors.email.message}
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Phone Number
                  </label>
                  <input
                    {...profileForm.register("phone")}
                    disabled={!editing}
                    className={`${inputClass} disabled:bg-gray-50 disabled:text-gray-600`}
                  />
                  {profileForm.formState.errors.phone && (
                    <p className="mt-1 text-xs text-red-500">
                      {profileForm.formState.errors.phone.message}
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Address
                  </label>
                  <input
                    {...profileForm.register("address")}
                    disabled={!editing}
                    className={`${inputClass} disabled:bg-gray-50 disabled:text-gray-600`}
                  />
                </div>
              </div>

              {editing && (
                <div className="flex justify-end gap-3 border-t border-gray-100 pt-5">
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex items-center gap-2 rounded-xl bg-[#D64E3D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#bd4032]"
                  >
                    <Save size={16} /> Save Changes
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* Security */}
          <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            <div className="border-b border-gray-100 px-5 py-5">
              <h3 className="font-bold">Security Settings</h3>
              <p className="mt-1 text-xs text-gray-500">
                Keep your administrator account secure.
              </p>
            </div>
            <div className="divide-y divide-gray-100">
              <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-orange-50 p-3 text-[#D64E3D]">
                    <LockKeyhole size={20} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Password</p>
                    <p className="mt-1 text-xs text-gray-400">
                      Change your account password.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setPasswordModal(true)}
                  className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:border-[#D64E3D] hover:text-[#D64E3D]"
                >
                  Change Password
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 p-5">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                    <Shield size={20} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">
                      Administrator Access
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      Your account role: {roleLabel}.
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
                  Active
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side */}
        <div className="space-y-6">
          {/* Account Summary */}
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <h3 className="font-bold">Account Summary</h3>
            <div className="mt-5 space-y-5">
              {[
                { icon: Mail, label: "Email", value: profile.email },
                { icon: Phone, label: "Phone", value: profile.phone },
                {
                  icon: MapPin,
                  label: "Location",
                  value: profile.address || "Not provided",
                },
                {
                  icon: CalendarDays,
                  label: "Member Since",
                  value: "December 2026",
                },
              ].map((item) => (
                <div key={item.label} className="flex items-start gap-3">
                  <div className="rounded-lg bg-gray-50 p-2 text-gray-500">
                    <item.icon size={16} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-gray-400">{item.label}</p>
                    <p className="mt-1 break-words text-sm font-medium text-gray-700">
                      {item.value}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">Recent Activity</h3>
              <Activity size={18} className="text-[#D64E3D]" />
            </div>
            <div className="mt-5 space-y-5">
              {activities.map((activity, index) => (
                <div key={activity.title} className="relative flex gap-3">
                  {index !== activities.length - 1 && (
                    <div className="absolute bottom-[-22px] left-[15px] top-9 w-px bg-gray-100" />
                  )}
                  <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFF1ED] text-[#D64E3D]">
                    <activity.icon size={15} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{activity.title}</p>
                    <p className="mt-1 text-xs leading-5 text-gray-400">
                      {activity.detail}
                    </p>
                    <p className="mt-2 flex items-center gap-1 text-[11px] text-gray-400">
                      <Clock size={12} /> {activity.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Account Badge */}
          <div className="rounded-2xl border border-[#F5D5CF] bg-[#FFF5F2] p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-white p-3 text-[#D64E3D] shadow-sm">
                <ShieldCheck size={22} />
              </div>
              <div>
                <p className="font-bold text-gray-900">{roleLabel}</p>
                <p className="mt-1 text-xs text-gray-500">
                  Highest access level
                </p>
              </div>
            </div>
            <p className="mt-4 text-xs leading-6 text-gray-600">
              This account has full administrative access to manage the Vabna
              Bari dashboard.
            </p>
          </div>
        </div>
      </div>

      {/* Password Modal */}
      {passwordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
              <div>
                <h3 className="font-bold">Change Password</h3>
                <p className="mt-1 text-xs text-gray-500">
                  Create a strong new password.
                </p>
              </div>
              <button
                onClick={() => {
                  setPasswordModal(false);
                  passwordForm.reset();
                }}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={passwordForm.handleSubmit(savePassword)}
              className="space-y-4 p-6"
            >
              {[
                { name: "currentPassword" as const, label: "Current Password" },
                { name: "newPassword" as const, label: "New Password" },
                {
                  name: "confirmPassword" as const,
                  label: "Confirm New Password",
                },
              ].map((field) => (
                <div key={field.name}>
                  <label className="mb-2 block text-sm font-semibold">
                    {field.label}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      {...passwordForm.register(field.name)}
                      className={`${inputClass} pr-12`}
                      placeholder="Enter password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {passwordForm.formState.errors[field.name] && (
                    <p className="mt-1 text-xs text-red-500">
                      {passwordForm.formState.errors[field.name]?.message}
                    </p>
                  )}
                </div>
              ))}
              <div className="flex justify-end gap-3 border-t border-gray-100 pt-5">
                <button
                  type="button"
                  onClick={() => {
                    setPasswordModal(false);
                    passwordForm.reset();
                  }}
                  className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#D64E3D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#bd4032]"
                >
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {notice && (
        <div className="fixed bottom-5 right-5 z-[60] flex items-center gap-3 rounded-xl bg-gray-900 px-4 py-3 text-sm font-medium text-white shadow-xl">
          <CheckCircle2 size={18} className="text-green-400" /> {notice}
        </div>
      )}
    </div>
  );
}
