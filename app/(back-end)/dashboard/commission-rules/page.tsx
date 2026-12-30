
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Percent,
  Banknote,
  Users,
  Layers,
  CalendarDays,
  RefreshCw,
  Power,
  Settings2,
} from "lucide-react";
import { z } from "zod";

type CommissionType = "fixed" | "percentage";

type Moderator = {
  id: string | number;
  name: string;
  phone?: string;
  referralCode?: string | null;
  status?: boolean;
  role?: string;
  userRoleByUserId?: {
    role?: {
      name?: string;
    };
  }[];
  roles?: {
    name?: string;
  }[];
};

type Product = {
  id: string | number;
  name: string;
  status?: boolean;
};

type Category = {
  id: string | number;
  name: string;
  status?: boolean;
};

type CommissionRule = {
  id: string;
  name: string;
  moderatorId: string;
  categoryId: string;
  productId: string;
  variantId: string;
  commissionUnitId: string;
  orderSource: string;
  commissionType: CommissionType;
  calculationBasis: string;
  commissionValue: string;
  minOrderAmount: string;
  maxCommission: string;
  priority: string;
  effectiveFrom: string;
  effectiveUntil: string;
  status: boolean;
  createdAt: string;
};

type RuleForm = Omit<CommissionRule, "id" | "createdAt">;

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "https://api.vabnabari.com/api";

const optionalId = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || (/^\d+$/.test(value) && value !== "0"),
    "সঠিক ID দিন"
  );

const ruleSchema = z
  .object({
    name: z.string().trim().min(2, "Rule name is required"),
    moderatorId: optionalId,
    categoryId: optionalId,
    productId: optionalId,
    variantId: optionalId,
    commissionUnitId: optionalId,
    orderSource: z.string().trim(),
    commissionType: z.enum(["fixed", "percentage"]),
    calculationBasis: z.enum(["per_order", "order_amount"]),
    commissionValue: z
      .string()
      .trim()
      .refine(
        (value) => value !== "" && Number.isFinite(Number(value)) && Number(value) > 0,
        "Commission value 0-এর বেশি হতে হবে"
      ),
    minOrderAmount: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || (Number.isFinite(Number(value)) && Number(value) >= 0),
        "Minimum amount 0 বা তার বেশি হতে হবে"
      ),
    maxCommission: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || (Number.isFinite(Number(value)) && Number(value) > 0),
        "Maximum commission 0-এর বেশি হতে হবে"
      ),
    priority: z
      .string()
      .trim()
      .refine(
        (value) => /^\d+$/.test(value) && Number(value) >= 0,
        "Priority একটি সঠিক সংখ্যা হতে হবে"
      ),
    effectiveFrom: z.string(),
    effectiveUntil: z.string(),
    status: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (
      data.commissionType === "fixed" &&
      data.calculationBasis !== "per_order"
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["calculationBasis"],
        message: "Fixed commission-এর basis per_order হতে হবে",
      });
    }

    if (
      data.commissionType === "percentage" &&
      data.calculationBasis !== "order_amount"
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["calculationBasis"],
        message: "Percentage commission-এর basis order_amount হতে হবে",
      });
    }

    if (
      data.effectiveFrom &&
      data.effectiveUntil &&
      new Date(data.effectiveUntil) < new Date(data.effectiveFrom)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["effectiveUntil"],
        message: "End date, start date-এর আগে হতে পারবে না",
      });
    }
  });

const emptyForm: RuleForm = {
  name: "",
  moderatorId: "",
  categoryId: "",
  productId: "",
  variantId: "",
  commissionUnitId: "",
  orderSource: "",
  commissionType: "percentage",
  calculationBasis: "order_amount",
  commissionValue: "",
  minOrderAmount: "",
  maxCommission: "",
  priority: "1",
  effectiveFrom: "",
  effectiveUntil: "",
  status: true,
};

function getArray(json: unknown): unknown[] {
  if (Array.isArray(json)) return json;

  if (json && typeof json === "object") {
    const obj = json as Record<string, unknown>;

    if (Array.isArray(obj.data)) return obj.data;

    if (
      obj.data &&
      typeof obj.data === "object" &&
      Array.isArray((obj.data as Record<string, unknown>).data)
    ) {
      return (obj.data as Record<string, unknown>).data as unknown[];
    }

    if (Array.isArray(obj.results)) return obj.results;
  }

  return [];
}

function formatMoney(value: string | number | null | undefined) {
  const amount = Number(value || 0);

  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

function formatDate(value: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function dateInputValue(value: unknown) {
  if (!value) return "";

  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

function normalizeRule(value: unknown): CommissionRule | null {
  if (!value || typeof value !== "object") return null;

  const item = value as Record<string, unknown>;
  const id = String(item.id ?? "");
  if (!id) return null;

  const commissionType: CommissionType =
    item.commissionType === "fixed" ? "fixed" : "percentage";

  return {
    id,
    name: String(item.name ?? "Commission Rule"),
    moderatorId: item.moderatorId == null ? "" : String(item.moderatorId),
    categoryId: item.categoryId == null ? "" : String(item.categoryId),
    productId: item.productId == null ? "" : String(item.productId),
    variantId: item.variantId == null ? "" : String(item.variantId),
    commissionUnitId:
      item.commissionUnitId == null ? "" : String(item.commissionUnitId),
    orderSource: String(item.orderSource ?? ""),
    commissionType,
    calculationBasis: String(
      item.calculationBasis ??
        (commissionType === "fixed" ? "per_order" : "order_amount")
    ),
    commissionValue: String(item.commissionValue ?? ""),
    minOrderAmount: item.minOrderAmount == null ? "" : String(item.minOrderAmount),
    maxCommission: item.maxCommission == null ? "" : String(item.maxCommission),
    priority: String(item.priority ?? "0"),
    effectiveFrom: dateInputValue(item.effectiveFrom),
    effectiveUntil: dateInputValue(item.effectiveUntil),
    status: item.status !== false,
    createdAt: String(item.createdAt ?? ""),
  };
}

export default function CommissionRulesPage() {
  const [rules, setRules] = useState<CommissionRule[]>([]);
  const [moderators, setModerators] = useState<Moderator[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(true);
  const [rulesError, setRulesError] = useState("");
  const [dropdownLoading, setDropdownLoading] = useState(true);
  const [dropdownError, setDropdownError] = useState("");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<RuleForm>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveLoading, setSaveLoading] = useState(false);

  const loadRules = useCallback(async () => {
    try {
      setLoading(true);
      setRulesError("");

      const response = await fetch(`${API_URL}/commission-rules`, {
        credentials: "include",
        cache: "no-store",
      });
      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(result.message || "Failed to load commission rules");
      }

      const nextRules = getArray(result)
        .map(normalizeRule)
        .filter((rule): rule is CommissionRule => Boolean(rule));
      setRules(nextRules);
    } catch (error) {
      console.error("Commission rules load error:", error);
      setRulesError(
        error instanceof Error ? error.message : "Failed to load commission rules"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadRules();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadRules]);

  // Dropdown data
  useEffect(() => {
    const fetchDropdownData = async () => {
      try {
        setDropdownLoading(true);
        setDropdownError("");

        const [moderatorRes, productRes, categoryRes] =
          await Promise.all([
            fetch(`${API_URL}/members`, {
              credentials: "include",
              cache: "no-store",
            }),
            fetch(`${API_URL}/products`, {
              credentials: "include",
              cache: "no-store",
            }),
            fetch(`${API_URL}/categories`, {
              credentials: "include",
              cache: "no-store",
            }),
          ]);

        if (!moderatorRes.ok || !productRes.ok || !categoryRes.ok) {
          throw new Error("Dropdown API request failed");
        }

        const [moderatorJson, productJson, categoryJson] =
          await Promise.all([
            moderatorRes.json(),
            productRes.json(),
            categoryRes.json(),
          ]);

        const moderatorData = getArray(moderatorJson) as Moderator[];
        const productData = getArray(productJson) as Product[];
        const categoryData = getArray(categoryJson) as Category[];

        const activeModerators = moderatorData.filter((item) => {
          const roleNames = [
            item.role,
            ...(item.roles || []).map((role) => role.name),
            ...(item.userRoleByUserId || []).map(
              (roleItem) => roleItem.role?.name
            ),
          ];

          const isModerator = roleNames.some(
            (name) => name?.toLowerCase() === "moderator"
          );

          return isModerator && item.status !== false;
        });

        setModerators(activeModerators);
        setProducts(productData.filter((item) => item.status !== false));
        setCategories(categoryData.filter((item) => item.status !== false));
      } catch (error) {
        console.error("Dropdown data error:", error);
        setDropdownError(
          "Moderator, Product অথবা Category data load করা যায়নি। API endpoint ও response format পরীক্ষা করুন।"
        );
      } finally {
        setDropdownLoading(false);
      }
    };

    fetchDropdownData();
  }, []);

  const filteredRules = useMemo(() => {
    return rules.filter((rule) => {
      const moderator = moderators.find(
        (item) => String(item.id) === rule.moderatorId
      );

      const product = products.find(
        (item) => String(item.id) === rule.productId
      );

      const category = categories.find(
        (item) => String(item.id) === rule.categoryId
      );

      const searchText = [
        rule.id,
        rule.name,
        moderator?.name,
        product?.name,
        category?.name,
        rule.orderSource,
        rule.commissionType,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(search.toLowerCase());

      const matchesType =
        typeFilter === "all" || rule.commissionType === typeFilter;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && rule.status) ||
        (statusFilter === "inactive" && !rule.status);

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [rules, moderators, products, categories, search, typeFilter, statusFilter]);

  const activeCount = rules.filter((rule) => rule.status).length;
  const fixedCount = rules.filter(
    (rule) => rule.commissionType === "fixed"
  ).length;
  const percentageCount = rules.filter(
    (rule) => rule.commissionType === "percentage"
  ).length;

  const openCreateModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (rule: CommissionRule) => {
    setEditingId(rule.id);

    setForm({
      name: rule.name,
      moderatorId: rule.moderatorId,
      categoryId: rule.categoryId,
      productId: rule.productId,
      variantId: rule.variantId,
      commissionUnitId: rule.commissionUnitId,
      orderSource: rule.orderSource,
      commissionType: rule.commissionType,
      calculationBasis: rule.calculationBasis,
      commissionValue: rule.commissionValue,
      minOrderAmount: rule.minOrderAmount,
      maxCommission: rule.maxCommission,
      priority: rule.priority,
      effectiveFrom: rule.effectiveFrom,
      effectiveUntil: rule.effectiveUntil,
      status: rule.status,
    });

    setErrors({});
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setErrors({});
  };

  const updateField = <K extends keyof RuleForm>(
    field: K,
    value: RuleForm[K]
  ) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [field]: "",
    }));
  };

  const handleCommissionType = (value: CommissionType) => {
    setForm((prev) => ({
      ...prev,
      commissionType: value,
      calculationBasis:
        value === "fixed" ? "per_order" : "order_amount",
    }));

    setErrors({});
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const result = ruleSchema.safeParse(form);

    if (!result.success) {
      const fieldErrors: Record<string, string> = {};

      result.error.issues.forEach((issue) => {
        const field = String(issue.path[0]);

        if (!fieldErrors[field]) {
          fieldErrors[field] = issue.message;
        }
      });

      setErrors(fieldErrors);
      return;
    }

    try {
      setSaveLoading(true);
      setErrors({});

      const response = await fetch(
        `${API_URL}/commission-rules${editingId ? `/${editingId}` : ""}`,
        {
          method: editingId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(result.data),
        }
      );
      const responseData = await response.json();

      if (!response.ok || responseData.success === false) {
        throw new Error(responseData.message || "Failed to save commission rule");
      }

      await loadRules();
      closeModal();
    } catch (error) {
      console.error("Commission rule save error:", error);
      setErrors({
        form:
          error instanceof Error
            ? error.message
            : "Failed to save commission rule",
      });
    } finally {
      setSaveLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm(
      "আপনি কি এই Commission Rule delete করতে চান?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`${API_URL}/commission-rules/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(result.message || "Failed to delete commission rule");
      }

      await loadRules();
    } catch (error) {
      console.error("Commission rule delete error:", error);
      setRulesError(
        error instanceof Error ? error.message : "Failed to delete commission rule"
      );
    }
  };

  const toggleStatus = async (id: string) => {
    const rule = rules.find((item) => item.id === id);
    if (!rule) return;

    try {
      const response = await fetch(`${API_URL}/commission-rules/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ...rule, status: !rule.status }),
      });
      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(result.message || "Failed to update commission rule");
      }

      await loadRules();
    } catch (error) {
      console.error("Commission rule status error:", error);
      setRulesError(
        error instanceof Error ? error.message : "Failed to update commission rule"
      );
    }
  };

  const getModeratorName = (id: string) => {
    if (!id) return "All Moderators";

    return (
      moderators.find((item) => String(item.id) === id)?.name ||
      `Moderator #${id}`
    );
  };

  const getProductName = (id: string) => {
    if (!id) return "All Products";

    return (
      products.find((item) => String(item.id) === id)?.name ||
      `Product #${id}`
    );
  };

  const getCategoryName = (id: string) => {
    if (!id) return "All Categories";

    return (
      categories.find((item) => String(item.id) === id)?.name ||
      `Category #${id}`
    );
  };

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none transition focus:border-[#D64E3D] focus:ring-2 focus:ring-[#D64E3D]/10";

  const labelClass = "mb-2 block text-sm font-medium text-gray-700";

  const errorText = (field: string) =>
    errors[field] ? (
      <p className="mt-1 text-xs text-red-500">{errors[field]}</p>
    ) : null;

  return (
    <div className="min-h-screen bg-[#F8F9FB] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D64E3D]/10 text-[#D64E3D]">
                <Settings2 size={22} />
              </div>

              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Commission Rules
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  Manage moderator commission rules and conditions.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D64E3D] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#bf4032]"
          >
            <Plus size={18} />
            Create Rule
          </button>
        </div>

        {/* Dropdown loading / error */}
        {dropdownLoading && (
          <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-500">
            <RefreshCw size={16} className="animate-spin" />
            Loading moderators, products and categories...
          </div>
        )}

        {dropdownError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            {dropdownError}
          </div>
        )}

        {rulesError && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            <span>{rulesError}</span>
            <button
              type="button"
              onClick={() => void loadRules()}
              className="shrink-0 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Retry
            </button>
          </div>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Rules</p>
                <h2 className="mt-2 text-3xl font-bold text-gray-900">
                  {rules.length}
                </h2>
              </div>
              <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                <Layers size={22} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Active Rules</p>
                <h2 className="mt-2 text-3xl font-bold text-green-600">
                  {activeCount}
                </h2>
              </div>
              <div className="rounded-xl bg-green-50 p-3 text-green-600">
                <Power size={22} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Fixed Rules</p>
                <h2 className="mt-2 text-3xl font-bold text-gray-900">
                  {fixedCount}
                </h2>
              </div>
              <div className="rounded-xl bg-orange-50 p-3 text-orange-600">
                <Banknote size={22} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Percentage Rules</p>
                <h2 className="mt-2 text-3xl font-bold text-gray-900">
                  {percentageCount}
                </h2>
              </div>
              <div className="rounded-xl bg-purple-50 p-3 text-purple-600">
                <Percent size={22} />
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search moderator, product, category..."
                className="w-full rounded-xl border border-gray-200 py-3 pl-11 pr-4 text-sm outline-none focus:border-[#D64E3D]"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#D64E3D]"
            >
              <option value="all">All Commission Types</option>
              <option value="fixed">Fixed</option>
              <option value="percentage">Percentage</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#D64E3D]"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* Rules Table */}
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <div>
              <h2 className="font-semibold text-gray-900">
                Commission Rule List
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                {filteredRules.length} rules found
              </p>
            </div>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-gray-500">
              Loading...
            </div>
          ) : filteredRules.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
              <div className="mb-3 rounded-2xl bg-gray-100 p-4 text-gray-400">
                <Layers size={28} />
              </div>
              <h3 className="font-semibold text-gray-800">
                No commission rules found
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Create your first commission rule to get started.
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-4 rounded-lg bg-[#D64E3D] px-4 py-2 text-sm font-medium text-white hover:bg-[#bf4032]"
              >
                Create Rule
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Rule Details</th>
                    <th className="px-5 py-4 font-semibold">Moderator</th>
                    <th className="px-5 py-4 font-semibold">Target</th>
                    <th className="px-5 py-4 font-semibold">Commission</th>
                    <th className="px-5 py-4 font-semibold">Priority</th>
                    <th className="px-5 py-4 font-semibold">Effective Date</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 text-right font-semibold">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {filteredRules.map((rule) => (
                    <tr key={rule.id} className="transition hover:bg-gray-50/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-gray-900">
                          {rule.name ||
                            (rule.commissionType === "fixed"
                              ? "Fixed Commission"
                              : "Percentage Commission")}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          ID: {rule.id}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#D64E3D]/10 text-[#D64E3D]">
                            <Users size={15} />
                          </div>
                          <span className="font-medium text-gray-700">
                            {getModeratorName(rule.moderatorId)}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-gray-700">
                          {getCategoryName(rule.categoryId)}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {getProductName(rule.productId)}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-bold text-gray-900">
                          {rule.commissionType === "fixed"
                            ? formatMoney(rule.commissionValue)
                            : `${rule.commissionValue}%`}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          {rule.calculationBasis}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-gray-700">
                        {rule.priority}
                      </td>

                      <td className="px-5 py-4 text-xs text-gray-500">
                        <p>{formatDate(rule.effectiveFrom)}</p>
                        <p className="mt-1">
                          To: {formatDate(rule.effectiveUntil)}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            rule.status
                              ? "bg-green-50 text-green-700"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {rule.status ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => toggleStatus(rule.id)}
                            title={rule.status ? "Deactivate" : "Activate"}
                            className="rounded-lg border border-gray-200 p-2 text-gray-500 transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-600"
                          >
                            <Power size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditModal(rule)}
                            title="Edit"
                            className="rounded-lg border border-gray-200 p-2 text-gray-500 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(rule.id)}
                            title="Delete"
                            className="rounded-lg border border-gray-200 p-2 text-gray-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 sm:p-6">
          <div className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-7">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {editingId ? "Edit Commission Rule" : "Create Commission Rule"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Set commission conditions for moderators and products.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              {errorText("form")}

              <div className="max-h-[72vh] space-y-6 overflow-y-auto p-5 sm:p-7">
                <section>
                  <label className={labelClass}>Rule Name</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="Example: Moderator product commission"
                    className={inputClass}
                  />
                  {errorText("name")}
                </section>

                {/* Target Selection */}
                <section>
                  <div className="mb-4 flex items-center gap-2">
                    <Users size={18} className="text-[#D64E3D]" />
                    <h3 className="font-semibold text-gray-900">
                      Rule Target
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Moderator</label>
                      <select
                        value={form.moderatorId}
                        onChange={(e) =>
                          updateField("moderatorId", e.target.value)
                        }
                        className={inputClass}
                      >
                        <option value="">All Moderators (Global Rule)</option>
                        {moderators.map((moderator) => (
                          <option
                            key={moderator.id}
                            value={String(moderator.id)}
                          >
                            {moderator.name}
                            {moderator.phone ? ` - ${moderator.phone}` : ""}
                            {moderator.referralCode
                              ? ` (${moderator.referralCode})`
                              : ""}
                          </option>
                        ))}
                      </select>
                      {errorText("moderatorId")}
                    </div>

                    <div>
                      <label className={labelClass}>Category</label>
                      <select
                        value={form.categoryId}
                        onChange={(e) =>
                          updateField("categoryId", e.target.value)
                        }
                        className={inputClass}
                      >
                        <option value="">All Categories</option>
                        {categories.map((category) => (
                          <option
                            key={category.id}
                            value={String(category.id)}
                          >
                            {category.name}
                          </option>
                        ))}
                      </select>
                      {errorText("categoryId")}
                    </div>

                    <div>
                      <label className={labelClass}>Product</label>
                      <select
                        value={form.productId}
                        onChange={(e) =>
                          updateField("productId", e.target.value)
                        }
                        className={inputClass}
                      >
                        <option value="">All Products</option>
                        {products.map((product) => (
                          <option key={product.id} value={String(product.id)}>
                            {product.name}
                          </option>
                        ))}
                      </select>
                      {errorText("productId")}
                    </div>

                    <div>
                      <label className={labelClass}>Variant ID (Optional)</label>
                      <input
                        type="number"
                        min="1"
                        value={form.variantId}
                        onChange={(e) =>
                          updateField("variantId", e.target.value)
                        }
                        placeholder="Enter variant ID"
                        className={inputClass}
                      />
                      {errorText("variantId")}
                    </div>

                    <div>
                      <label className={labelClass}>
                        Commission Unit ID (Optional)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={form.commissionUnitId}
                        onChange={(e) =>
                          updateField("commissionUnitId", e.target.value)
                        }
                        placeholder="Enter commission unit ID"
                        className={inputClass}
                      />
                      {errorText("commissionUnitId")}
                    </div>

                    <div>
                      <label className={labelClass}>
                        Order Source (Optional)
                      </label>
                      <input
                        type="text"
                        value={form.orderSource}
                        onChange={(e) =>
                          updateField("orderSource", e.target.value)
                        }
                        placeholder="Enter actual order source"
                        className={inputClass}
                      />
                      {errorText("orderSource")}
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-gray-400">
                    Moderator, Category অথবা Product ফাঁকা রাখলে সংশ্লিষ্ট
                    ক্ষেত্রে rule-টি global matching-এর জন্য থাকবে।
                  </p>
                </section>

                <div className="border-t border-gray-100" />

                {/* Commission Type */}
                <section>
                  <div className="mb-4 flex items-center gap-2">
                    <Banknote size={18} className="text-[#D64E3D]" />
                    <h3 className="font-semibold text-gray-900">
                      Commission Configuration
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => handleCommissionType("fixed")}
                      className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                        form.commissionType === "fixed"
                          ? "border-[#D64E3D] bg-[#D64E3D]/5"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <div className="rounded-lg bg-orange-100 p-2 text-orange-600">
                        <Banknote size={20} />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800">Fixed</p>
                        <p className="text-xs text-gray-500">
                          Fixed amount per eligible order
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCommissionType("percentage")}
                      className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                        form.commissionType === "percentage"
                          ? "border-[#D64E3D] bg-[#D64E3D]/5"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      <div className="rounded-lg bg-purple-100 p-2 text-purple-600">
                        <Percent size={20} />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800">
                          Percentage
                        </p>
                        <p className="text-xs text-gray-500">
                          Percentage of eligible order amount
                        </p>
                      </div>
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>
                        Commission Value{" "}
                        {form.commissionType === "percentage" ? "(%)" : "(৳)"}
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.commissionValue}
                        onChange={(e) =>
                          updateField("commissionValue", e.target.value)
                        }
                        placeholder={
                          form.commissionType === "percentage"
                            ? "Example: 5"
                            : "Example: 20"
                        }
                        className={inputClass}
                      />
                      {errorText("commissionValue")}
                    </div>

                    <div>
                      <label className={labelClass}>Calculation Basis</label>
                      <input
                        readOnly
                        value={
                          form.calculationBasis === "per_order"
                            ? "Per Order"
                            : "Order Amount"
                        }
                        className={`${inputClass} bg-gray-50 text-gray-500`}
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Minimum Order Amount (৳)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.minOrderAmount}
                        onChange={(e) =>
                          updateField("minOrderAmount", e.target.value)
                        }
                        placeholder="Optional"
                        className={inputClass}
                      />
                      {errorText("minOrderAmount")}
                    </div>

                    <div>
                      <label className={labelClass}>
                        Maximum Commission (৳)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.maxCommission}
                        onChange={(e) =>
                          updateField("maxCommission", e.target.value)
                        }
                        placeholder="Optional"
                        className={inputClass}
                      />
                      {errorText("maxCommission")}
                    </div>
                  </div>

                  {form.commissionType === "fixed" && (
                    <p className="mt-3 rounded-lg bg-orange-50 p-3 text-xs text-orange-700">
                      Fixed commission: প্রতি eligible order-এর জন্য নির্দিষ্ট
                      amount হিসাব হবে।
                    </p>
                  )}

                  {form.commissionType === "percentage" && (
                    <p className="mt-3 rounded-lg bg-purple-50 p-3 text-xs text-purple-700">
                      Percentage commission: eligible order amount-এর
                      নির্দিষ্ট percentage হিসাব হবে।
                    </p>
                  )}
                </section>

                <div className="border-t border-gray-100" />

                {/* Priority and dates */}
                <section>
                  <div className="mb-4 flex items-center gap-2">
                    <CalendarDays size={18} className="text-[#D64E3D]" />
                    <h3 className="font-semibold text-gray-900">
                      Rule Schedule
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Priority</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={form.priority}
                        onChange={(e) =>
                          updateField("priority", e.target.value)
                        }
                        className={inputClass}
                      />
                      {errorText("priority")}
                    </div>

                    <div>
                      <label className={labelClass}>Status</label>
                      <select
                        value={form.status ? "active" : "inactive"}
                        onChange={(e) =>
                          updateField("status", e.target.value === "active")
                        }
                        className={inputClass}
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>

                    <div>
                      <label className={labelClass}>Effective From</label>
                      <input
                        type="date"
                        value={form.effectiveFrom}
                        onChange={(e) =>
                          updateField("effectiveFrom", e.target.value)
                        }
                        className={inputClass}
                      />
                      {errorText("effectiveFrom")}
                    </div>

                    <div>
                      <label className={labelClass}>Effective Until</label>
                      <input
                        type="date"
                        value={form.effectiveUntil}
                        onChange={(e) =>
                          updateField("effectiveUntil", e.target.value)
                        }
                        className={inputClass}
                      />
                      {errorText("effectiveUntil")}
                    </div>
                  </div>
                </section>

                {/* Preview */}
                <section className="rounded-xl border border-[#D64E3D]/15 bg-[#D64E3D]/5 p-4">
                  <p className="mb-3 text-sm font-semibold text-gray-800">
                    Rule Preview
                  </p>

                  <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-gray-500">Moderator</p>
                      <p className="mt-1 font-medium text-gray-800">
                        {getModeratorName(form.moderatorId)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Commission</p>
                      <p className="mt-1 font-bold text-[#D64E3D]">
                        {form.commissionValue
                          ? form.commissionType === "fixed"
                            ? formatMoney(form.commissionValue)
                            : `${form.commissionValue}%`
                          : "Not set"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Category</p>
                      <p className="mt-1 font-medium text-gray-800">
                        {getCategoryName(form.categoryId)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Product</p>
                      <p className="mt-1 font-medium text-gray-800">
                        {getProductName(form.productId)}
                      </p>
                    </div>
                  </div>
                </section>
              </div>

              {/* Footer */}
              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saveLoading}
                  className="rounded-xl bg-[#D64E3D] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#bf4032]"
                >
                  {saveLoading
                    ? "Saving..."
                    : editingId
                      ? "Update Rule"
                      : "Create Rule"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
