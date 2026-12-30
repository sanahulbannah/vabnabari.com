/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  FolderTree,
  Pencil,
  Trash2,
  ChevronRight,
  Loader2,
  Package,
} from "lucide-react";

type Category = {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
  image: string | null;
  description: string | null;
  attributeConfig: unknown;
  sortOrder: number;
  status: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: {
    productByCategoryId: number;
    categoryByParentId: number;
    commissionRuleByCategoryId: number;
  };
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadCategories() {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/categories`);

      if (!response.ok) throw new Error("Failed to load categories");

      const result = await response.json();
      setCategories(result.data ?? result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCategories();
  }, []);

  const filteredCategories = useMemo(() => {
    return categories
      .filter((category) => {
        const matchesSearch =
          category.name.toLowerCase().includes(search.toLowerCase()) ||
          category.slug.toLowerCase().includes(search.toLowerCase());

        const matchesType =
          typeFilter === "all" ||
          (typeFilter === "main" && !category.parentId) ||
          (typeFilter === "sub" && Boolean(category.parentId));

        const matchesStatus =
          statusFilter === "all" ||
          (statusFilter === "active" && category.status) ||
          (statusFilter === "inactive" && !category.status);

        return matchesSearch && matchesType && matchesStatus;
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [categories, search, typeFilter, statusFilter]);

  const totalProducts = categories.reduce(
    (sum, category) =>
      sum + (category._count?.productByCategoryId ?? 0),
    0
  );

  const activeCount = categories.filter((item) => item.status).length;
  const mainCount = categories.filter((item) => !item.parentId).length;
  const subCount = categories.filter((item) => item.parentId).length;

  async function toggleStatus(category: Category) {
    const response = await fetch(`${API_URL}/categories/${category.id}`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: !category.status }),
    });

    if (!response.ok) {
      alert("Unable to update category status");
      return;
    }

    setCategories((prev) =>
      prev.map((item) =>
        item.id === category.id
          ? { ...item, status: !item.status }
          : item
      )
    );
  }

  async function deleteCategory(category: Category) {
    const products = category._count?.productByCategoryId ?? 0;
    const children = category._count?.categoryByParentId ?? 0;
    const commissionRules =
      category._count?.commissionRuleByCategoryId ?? 0;

    if (products || children || commissionRules) {
      alert(
        "This category cannot be deleted because it has related products, subcategories or commission rules."
      );
      return;
    }

    if (!confirm(`Are you sure you want to delete "${category.name}"?`)) {
      return;
    }

    const response = await fetch(`${API_URL}/categories/${category.id}`, {
      method: "DELETE",
      credentials: "include",
    });

    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      alert(result.message || "Unable to delete category");
      return;
    }

    setCategories((prev) =>
      prev.filter((item) => item.id !== category.id)
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="animate-spin text-[#D64E3D]" size={28} />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Categories
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage product categories and their attributes.
          </p>
        </div>

        <Link
          href="/dashboard/categories/create"
          className="flex items-center gap-2 rounded-lg bg-[#D64E3D] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#bd4032]"
        >
          <Plus size={18} />
          Add Category
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
          {error}
          <button
            onClick={loadCategories}
            className="ml-3 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total Categories", value: categories.length, icon: FolderTree },
          { label: "Main Categories", value: mainCount, icon: FolderTree },
          { label: "Subcategories", value: subCount, icon: ChevronRight },
          { label: "Products", value: totalProducts, icon: Package },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-xl border border-gray-200 bg-white p-4"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{item.label}</p>
                <Icon size={19} className="text-[#D64E3D]" />
              </div>
              <p className="mt-3 text-2xl font-semibold text-gray-900">
                {item.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 lg:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search category name or slug..."
            className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#D64E3D]"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#D64E3D]"
        >
          <option value="all">All Categories</option>
          <option value="main">Main Categories</option>
          <option value="sub">Subcategories</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#D64E3D]"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <div>
            <h2 className="font-semibold text-gray-900">
              Category List
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              {filteredCategories.length} categories found
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-3 font-medium">Category</th>
                <th className="px-5 py-3 font-medium">Parent</th>
                <th className="px-5 py-3 font-medium">Products</th>
                <th className="px-5 py-3 font-medium">Subcategories</th>
                <th className="px-5 py-3 font-medium">Order</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {filteredCategories.map((category) => {
                const parent = categories.find(
                  (item) => item.id === category.parentId
                );

                return (
                  <tr key={category.id} className="hover:bg-gray-50/70">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {category.image ? (
                          <img
                            src={category.image}
                            alt={category.name}
                            className="h-10 w-10 rounded-lg border border-gray-100 object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FFF5F2] text-[#D64E3D]">
                            <FolderTree size={19} />
                          </div>
                        )}

                        <div>
                          <p className="font-medium text-gray-900">
                            {category.name}
                          </p>
                          <p className="mt-0.5 text-xs text-gray-400">
                            {category.slug}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-gray-500">
                      {parent?.name ?? "—"}
                    </td>

                    <td className="px-5 py-4 text-gray-700">
                      {category._count?.productByCategoryId ?? 0}
                    </td>

                    <td className="px-5 py-4 text-gray-700">
                      {category._count?.categoryByParentId ?? 0}
                    </td>

                    <td className="px-5 py-4 text-gray-700">
                      {category.sortOrder}
                    </td>

                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => toggleStatus(category)}
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          category.status
                            ? "bg-green-50 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {category.status ? "Active" : "Inactive"}
                      </button>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/dashboard/categories/${category.id}/edit`}
                          title="Edit category"
                          className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:border-[#D64E3D] hover:text-[#D64E3D]"
                        >
                          <Pencil size={16} />
                        </Link>

                        <button
                          type="button"
                          onClick={() => deleteCategory(category)}
                          title="Delete category"
                          className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredCategories.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center">
                    <FolderTree
                      size={32}
                      className="mx-auto mb-3 text-gray-300"
                    />
                    <p className="font-medium text-gray-700">
                      No categories found
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      Try changing your search or filters.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-gray-400">
        Showing category data from your Category model.
      </p>
    </div>
  );
}
