"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import {
  Settings,
  Store,
  Globe,
  ShoppingCart,
  Bell,
  ShieldCheck,
  Save,
  RotateCcw,
  Upload,
  Image as ImageIcon,
  Mail,
  Phone,
  MapPin,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Trash2,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

type Tab = "general" | "storefront" | "orders" | "notifications" | "security";

const initialSettings = {
  storeName: "Vabna Bari",
  storeEmail: "support@vabnabari.com",
  phone: "+880 1700-000000",
  address: "Dhaka, Bangladesh",
  description: "Your trusted online shopping destination.",
  logoUrl: "/vabnabari-logo-no-bg.png",
  logoPublicId: "",
  currency: "BDT",
  timezone: "Asia/Dhaka",
  language: "bn",
  dateFormat: "DD/MM/YYYY",
  orderPrefix: "VB",
  minimumOrder: "100",
  lowStockThreshold: "5",
  reserveStock: true,
  guestCheckout: true,
  orderEmail: true,
  orderSms: false,
  lowStockNotification: true,
  customerRegistration: true,
  twoFactor: false,
  sessionTimeout: "60",
  maintenanceMode: false,
  primaryColor: "#D64E3D",
};

type SettingsType = typeof initialSettings;

const tabs: {
  id: Tab;
  label: string;
  description: string;
  icon: typeof Settings;
}[] = [
  {
    id: "general",
    label: "General",
    description: "Store information",
    icon: Store,
  },
  {
    id: "storefront",
    label: "Storefront",
    description: "Regional preferences",
    icon: Globe,
  },
  {
    id: "orders",
    label: "Orders",
    description: "Order preferences",
    icon: ShoppingCart,
  },
  {
    id: "notifications",
    label: "Notifications",
    description: "Alerts and updates",
    icon: Bell,
  },
  {
    id: "security",
    label: "Security",
    description: "Access preferences",
    icon: ShieldCheck,
  },
];

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#D64E3D] focus:ring-2 focus:ring-[#D64E3D]/10";

function Field({
  label,
  children,
  description,
}: {
  label: string;
  children: ReactNode;
  description?: string;
}) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-gray-700">
        {label}
      </label>
      {children}
      {description && (
        <p className="text-xs leading-5 text-gray-400">{description}</p>
      )}
    </div>
  );
}

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div>
        <p className="text-sm font-semibold text-gray-800">{label}</p>
        <p className="mt-1 text-xs leading-5 text-gray-400">{description}</p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          checked ? "bg-[#D64E3D]" : "bg-gray-200"
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      <div className="border-b border-gray-100 px-5 py-4 sm:px-6">
        <h2 className="font-bold text-gray-900">{title}</h2>
        <p className="mt-1 text-xs text-gray-400">{description}</p>
      </div>

      <div className="space-y-5 p-5 sm:p-6">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("general");
  const [settings, setSettings] = useState<SettingsType>(initialSettings);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const [oldLogoPublicId, setOldLogoPublicId] = useState("");

  // Get settings from backend
  const getSettings = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await fetch(`${API_URL}/setting`, {
        method: "GET",
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Settings আনতে সমস্যা হয়েছে।");
      }

      setSettings({
        ...initialSettings,
        ...data,
      });

      setOldLogoPublicId(data.logoPublicId || "");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Settings আনতে সমস্যা হয়েছে।",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getSettings();
  }, []);

  // Update settings
  const update = <K extends keyof SettingsType>(
    key: K,
    value: SettingsType[K],
  ) => {
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }));

    setSaved(false);
  };

  const handleLogo = async (file?: File) => {
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      alert("Please select a PNG, JPG or WebP image.");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("Image size must be less than 2MB.");
      return;
    }

    try {
      setUploading(true);
      setError("");

      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`${API_URL}/upload`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Logo upload করা যায়নি।");
      }

      const imageUrl = data.url || data.data?.url;
      const publicId =
        data.public_id ||
        data.publicId ||
        data.data?.public_id ||
        data.data?.publicId;

      if (!imageUrl || !publicId) {
        throw new Error(
          "Upload response-এ image URL অথবা public ID পাওয়া যায়নি।",
        );
      }

      setSettings((prev) => ({
        ...prev,
        logoUrl: imageUrl,
        logoPublicId: publicId,
      }));

      setSaved(false);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Logo upload করা যায়নি।",
      );
    } finally {
      setUploading(false);
    }
  };

  // Delete image from Cloudinary
  const deleteLogo = async (publicId: string) => {
    if (!publicId) return;

    const res = await fetch(`${API_URL}/destroy`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
        public_id: publicId,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "পুরোনো Logo delete করা যায়নি।");
    }
  };

  // Save settings to backend
  const handleSave = async () => {
    try {
      setSaving(true);
      setError("");

      const res = await fetch(`${API_URL}/setting`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(settings),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Settings Save করা যায়নি।");
      }

      setSettings({
        ...initialSettings,
        ...(data.setting || settings),
      });

      // Delete old logo only after new settings are saved
      if (oldLogoPublicId && oldLogoPublicId !== settings.logoPublicId) {
        try {
          await deleteLogo(oldLogoPublicId);
        } catch (error) {
          console.error("Old logo delete error:", error);
        }
      }

      setOldLogoPublicId(settings.logoPublicId);
      setSaved(true);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Settings Save করা যায়নি।",
      );
    } finally {
      setSaving(false);
    }
  };

  // Reset unsaved changes
  const handleReset = () => {
    getSettings();
    setSaved(false);
    setError("");
  };

  // Remove current logo
  const handleRemoveLogo = async () => {
    if (!settings.logoPublicId) {
      update("logoUrl", "");
      return;
    }

    const confirmDelete = window.confirm(
      "আপনি কি Logo পরিবর্তন করে Default Logo ব্যবহার করতে চান?",
    );

    if (!confirmDelete) return;

    try {
      setError("");

      await deleteLogo(settings.logoPublicId);

      setSettings((prev) => ({
        ...prev,
        logoUrl: "",
        logoPublicId: "",
      }));

      setOldLogoPublicId("");
      setSaved(false);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Logo delete করা যায়নি।",
      );
    }
  };

  const currentTab = tabs.find((tab) => tab.id === activeTab)!;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F9FB]">
        <p className="text-sm text-gray-500">Loading settings...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-6 bg-[#F8F9FB] p-4 text-gray-900 sm:p-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 flex items-center gap-2 text-sm text-gray-400">
            <Settings size={15} />
            <span>Dashboard</span>
            <ChevronRight size={14} />
            <span className="text-gray-600">Settings</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage your store configuration and preferences.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleReset}
            disabled={saving || uploading}
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            <RotateCcw size={16} />
            Reset
          </button>

          <button
            onClick={handleSave}
            disabled={saving || uploading}
            className="flex items-center gap-2 rounded-xl bg-[#D64E3D] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#bd4032] disabled:opacity-50"
          >
            <Save size={16} />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {saved && (
        <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          <CheckCircle2 size={18} />
          Settings saved successfully.
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* Sidebar */}
        <aside className="rounded-2xl border border-gray-100 bg-white p-3 shadow-sm">
          <div className="px-3 pb-3 pt-2">
            <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Configuration
            </p>
          </div>

          <nav className="space-y-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${
                    active
                      ? "bg-[#FFF1ED] text-[#D64E3D]"
                      : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <Icon size={19} />

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{tab.label}</p>
                    <p
                      className={`mt-0.5 text-xs ${
                        active ? "text-[#D64E3D]/70" : "text-gray-400"
                      }`}
                    >
                      {tab.description}
                    </p>
                  </div>

                  {active && <ChevronRight size={16} />}
                </button>
              );
            })}
          </nav>

          <div className="mt-5 rounded-xl bg-[#FFF8F6] p-4">
            <div className="flex items-center gap-2 text-[#D64E3D]">
              <AlertCircle size={17} />
              <span className="text-xs font-bold">Store Settings</span>
            </div>

            <p className="mt-2 text-xs leading-5 text-gray-500">
              Your store settings are connected to the backend.
            </p>
          </div>
        </aside>

        {/* Content */}
        <main className="min-w-0 space-y-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#FFF1ED] p-3 text-[#D64E3D]">
              <currentTab.icon size={21} />
            </div>

            <div>
              <h2 className="text-lg font-bold">{currentTab.label}</h2>
              <p className="text-xs text-gray-400">{currentTab.description}</p>
            </div>
          </div>

          {/* General */}
          {activeTab === "general" && (
            <>
              <Section
                title="Store Information"
                description="Basic information about your online store."
              >
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Store Name">
                    <input
                      className={inputClass}
                      value={settings.storeName}
                      onChange={(e) => update("storeName", e.target.value)}
                    />
                  </Field>

                  <Field label="Store Email">
                    <div className="relative">
                      <Mail
                        className="absolute left-3 top-3.5 text-gray-400"
                        size={17}
                      />
                      <input
                        type="email"
                        className={`${inputClass} pl-10`}
                        value={settings.storeEmail}
                        onChange={(e) => update("storeEmail", e.target.value)}
                      />
                    </div>
                  </Field>

                  <Field label="Contact Phone">
                    <div className="relative">
                      <Phone
                        className="absolute left-3 top-3.5 text-gray-400"
                        size={17}
                      />
                      <input
                        className={`${inputClass} pl-10`}
                        value={settings.phone}
                        onChange={(e) => update("phone", e.target.value)}
                      />
                    </div>
                  </Field>

                  <Field label="Store Address">
                    <div className="relative">
                      <MapPin
                        className="absolute left-3 top-3.5 text-gray-400"
                        size={17}
                      />
                      <input
                        className={`${inputClass} pl-10`}
                        value={settings.address}
                        onChange={(e) => update("address", e.target.value)}
                      />
                    </div>
                  </Field>
                </div>

                <Field label="Store Description">
                  <textarea
                    rows={3}
                    className={inputClass}
                    value={settings.description}
                    onChange={(e) => update("description", e.target.value)}
                  />
                </Field>
              </Section>

              <Section
                title="Store Logo"
                description="Upload the logo used in your storefront."
              >
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                  <div className="flex h-28 w-40 items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 p-3">
                    {settings.logoUrl ? (
                      <img
                        src={settings.logoUrl}
                        alt="Store logo"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <ImageIcon className="text-gray-300" size={32} />
                    )}
                  </div>

                  <div>
                    <div className="flex flex-wrap gap-2">
                      <label
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 ${
                          uploading ? "pointer-events-none opacity-50" : ""
                        }`}
                      >
                        <Upload size={16} />
                        {uploading ? "Uploading..." : "Upload Logo"}

                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          disabled={uploading}
                          onChange={(e) => {
                            handleLogo(e.target.files?.[0]);
                            e.target.value = "";
                          }}
                        />
                      </label>

                      {settings.logoUrl && (
                        <button
                          type="button"
                          onClick={handleRemoveLogo}
                          className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                        >
                          <Trash2 size={16} />
                          Remove
                        </button>
                      )}
                    </div>

                    <p className="mt-2 text-xs text-gray-400">
                      PNG, JPG or WebP. Maximum file size 2MB.
                    </p>
                  </div>
                </div>
              </Section>
            </>
          )}

          {/* Storefront */}
          {activeTab === "storefront" && (
            <>
              <Section
                title="Regional Preferences"
                description="Configure currency, language and time settings."
              >
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Currency">
                    <select
                      className={inputClass}
                      value={settings.currency}
                      onChange={(e) => update("currency", e.target.value)}
                    >
                      <option value="BDT">BDT — Bangladeshi Taka (৳)</option>
                      <option value="USD">USD — US Dollar ($)</option>
                      <option value="EUR">EUR — Euro (€)</option>
                      <option value="INR">INR — Indian Rupee (₹)</option>
                    </select>
                  </Field>

                  <Field label="Language">
                    <select
                      className={inputClass}
                      value={settings.language}
                      onChange={(e) => update("language", e.target.value)}
                    >
                      <option value="bn">বাংলা</option>
                      <option value="en">English</option>
                    </select>
                  </Field>

                  <Field label="Timezone">
                    <select
                      className={inputClass}
                      value={settings.timezone}
                      onChange={(e) => update("timezone", e.target.value)}
                    >
                      <option value="Asia/Dhaka">Asia/Dhaka (GMT+6)</option>
                      <option value="Asia/Kolkata">
                        Asia/Kolkata (GMT+5:30)
                      </option>
                      <option value="UTC">UTC</option>
                    </select>
                  </Field>

                  <Field label="Date Format">
                    <select
                      className={inputClass}
                      value={settings.dateFormat}
                      onChange={(e) => update("dateFormat", e.target.value)}
                    >
                      <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                      <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                      <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                    </select>
                  </Field>
                </div>
              </Section>

              <Section
                title="Store Appearance"
                description="Customize the storefront accent color."
              >
                <Field label="Primary Brand Color">
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={settings.primaryColor}
                      onChange={(e) => update("primaryColor", e.target.value)}
                      className="h-12 w-14 cursor-pointer rounded-lg border border-gray-200 bg-white p-1"
                    />

                    <input
                      className={`${inputClass} max-w-xs`}
                      value={settings.primaryColor}
                      onChange={(e) => update("primaryColor", e.target.value)}
                    />
                  </div>

                  <div className="mt-3 flex items-center gap-3">
                    <span
                      className="rounded-lg px-4 py-2 text-sm font-semibold text-white"
                      style={{
                        backgroundColor: settings.primaryColor,
                      }}
                    >
                      Button Preview
                    </span>
                    <span className="text-xs text-gray-400">
                      Preview of your brand color
                    </span>
                  </div>
                </Field>
              </Section>
            </>
          )}

          {/* Orders */}
          {activeTab === "orders" && (
            <>
              <Section
                title="Order Configuration"
                description="Configure how orders are created and processed."
              >
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Order Number Prefix">
                    <input
                      className={inputClass}
                      value={settings.orderPrefix}
                      onChange={(e) => update("orderPrefix", e.target.value)}
                    />
                  </Field>

                  <Field label="Minimum Order Amount (৳)">
                    <input
                      type="number"
                      min="0"
                      className={inputClass}
                      value={settings.minimumOrder}
                      onChange={(e) => update("minimumOrder", e.target.value)}
                    />
                  </Field>

                  <Field label="Low Stock Alert Threshold">
                    <input
                      type="number"
                      min="0"
                      className={inputClass}
                      value={settings.lowStockThreshold}
                      onChange={(e) =>
                        update("lowStockThreshold", e.target.value)
                      }
                    />
                  </Field>
                </div>
              </Section>

              <Section
                title="Order Behavior"
                description="Control checkout and stock reservation preferences."
              >
                <div className="divide-y divide-gray-100">
                  <Toggle
                    label="Reserve Stock on Order Placement"
                    description="Reserve available stock when a customer places an order."
                    checked={settings.reserveStock}
                    onChange={(v) => update("reserveStock", v)}
                  />

                  <Toggle
                    label="Allow Guest Checkout"
                    description="Allow customers to place orders without creating an account."
                    checked={settings.guestCheckout}
                    onChange={(v) => update("guestCheckout", v)}
                  />

                  <Toggle
                    label="Customer Registration"
                    description="Allow new customers to create an account."
                    checked={settings.customerRegistration}
                    onChange={(v) => update("customerRegistration", v)}
                  />
                </div>
              </Section>
            </>
          )}

          {/* Notifications */}
          {activeTab === "notifications" && (
            <>
              <Section
                title="Order Notifications"
                description="Choose which order events should trigger notifications."
              >
                <div className="divide-y divide-gray-100">
                  <Toggle
                    label="Order Email Notifications"
                    description="Receive email notifications when new orders are placed."
                    checked={settings.orderEmail}
                    onChange={(v) => update("orderEmail", v)}
                  />

                  <Toggle
                    label="Order SMS Notifications"
                    description="Receive SMS alerts for order activity."
                    checked={settings.orderSms}
                    onChange={(v) => update("orderSms", v)}
                  />
                </div>
              </Section>

              <Section
                title="Inventory Notifications"
                description="Stay informed about product stock levels."
              >
                <div className="divide-y divide-gray-100">
                  <Toggle
                    label="Low Stock Alerts"
                    description="Notify administrators when product stock is running low."
                    checked={settings.lowStockNotification}
                    onChange={(v) => update("lowStockNotification", v)}
                  />
                </div>
              </Section>
            </>
          )}

          {/* Security */}
          {activeTab === "security" && (
            <>
              <Section
                title="Login Security"
                description="Manage account access and session preferences."
              >
                <div className="divide-y divide-gray-100">
                  <Toggle
                    label="Two-Factor Authentication"
                    description="Require an additional verification step for administrator login."
                    checked={settings.twoFactor}
                    onChange={(v) => update("twoFactor", v)}
                  />
                </div>

                <Field
                  label="Session Timeout"
                  description="Automatically expire inactive admin sessions."
                >
                  <select
                    className={inputClass}
                    value={settings.sessionTimeout}
                    onChange={(e) => update("sessionTimeout", e.target.value)}
                  >
                    <option value="15">15 minutes</option>
                    <option value="30">30 minutes</option>
                    <option value="60">1 hour</option>
                    <option value="120">2 hours</option>
                    <option value="480">8 hours</option>
                  </select>
                </Field>
              </Section>

              <Section
                title="Store Availability"
                description="Control whether customers can access the storefront."
              >
                <div className="divide-y divide-gray-100">
                  <Toggle
                    label="Maintenance Mode"
                    description="Temporarily disable storefront access for customers."
                    checked={settings.maintenanceMode}
                    onChange={(v) => update("maintenanceMode", v)}
                  />
                </div>

                {settings.maintenanceMode && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    Maintenance mode is enabled. Backend storefront restrictions
                    must also be implemented.
                  </div>
                )}
              </Section>
            </>
          )}

          {/* Bottom actions */}
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
            <p className="text-xs text-gray-400">
              Remember to save your changes before leaving this page.
            </p>

            <div className="flex gap-2">
              <button
                onClick={handleReset}
                disabled={saving || uploading}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
              >
                Reset
              </button>

              <button
                onClick={handleSave}
                disabled={saving || uploading}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#D64E3D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#bd4032] disabled:opacity-50"
              >
                <Save size={16} />
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
