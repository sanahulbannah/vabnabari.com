
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Tags,
  X,
  Loader2,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";

const schema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  slug: z.string()
    .min(2, "Slug is required")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens"),
  inputType: z.string().min(1, "Input type is required"),
  status: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

type Attribute = {
  id: string;
  name: string;
  slug: string;
  inputType: string;
  status: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: {
    attributeValueByAttributeId: number;
  };
};

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#D64E3D] focus:ring-2 focus:ring-[#D64E3D]/10";

export default function AttributesPage() {
  const [attributes, setAttributes] = useState<Attribute[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Attribute | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      slug: "",
      inputType: "select",
      status: true,
    },
  });

  const watchedName = watch("name");

  useEffect(() => {
    if (!editing) {
      const slug = watchedName
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      setValue("slug", slug);
    }
  }, [watchedName, editing, setValue]);

  async function loadAttributes() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/attributes");
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to load attributes");
      }

      setAttributes(result.data ?? result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAttributes();
  }, []);

  function openCreateModal() {
    setEditing(null);
    reset({
      name: "",
      slug: "",
      inputType: "select",
      status: true,
    });
    setModalOpen(true);
  }

  function openEditModal(attribute: Attribute) {
    setEditing(attribute);
    reset({
      name: attribute.name,
      slug: attribute.slug,
      inputType: attribute.inputType,
      status: attribute.status,
    });
    setModalOpen(true);
  }

  async function onSubmit(values: FormValues) {
    setSaving(true);
    setError("");

    try {
      const response = await fetch(
        editing ? `/api/attributes/${editing.id}` : "/api/attributes",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to save attribute");
      }

      setModalOpen(false);
      await loadAttributes();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(attribute: Attribute) {
    const response = await fetch(`/api/attributes/${attribute.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: !attribute.status }),
    });

    if (!response.ok) {
      alert("Unable to update status");
      return;
    }

    setAttributes((prev) =>
      prev.map((item) =>
        item.id === attribute.id
          ? { ...item, status: !item.status }
          : item
      )
    );
  }

  async function deleteAttribute(attribute: Attribute) {
    const valueCount = attribute._count?.attributeValueByAttributeId ?? 0;

    if (valueCount > 0) {
      alert(
        `This attribute has ${valueCount} values. Remove or reassign them before deleting.`
      );
      return;
    }

    if (!confirm(`Delete "${attribute.name}"?`)) return;

    const response = await fetch(`/api/attributes/${attribute.id}`, {
      method: "DELETE",
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      alert(result.message || "Unable to delete attribute");
      return;
    }

    setAttributes((prev) =>
      prev.filter((item) => item.id !== attribute.id)
    );
  }

  const filtered = attributes.filter((attribute) => {
    const matchesSearch =
      attribute.name.toLowerCase().includes(search.toLowerCase()) ||
      attribute.slug.toLowerCase().includes(search.toLowerCase()) ||
      attribute.inputType.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && attribute.status) ||
      (statusFilter === "inactive" && !attribute.status);

    return matchesSearch && matchesStatus;
  });

  const activeCount = attributes.filter((item) => item.status).length;
  const totalValues = attributes.reduce(
    (sum, item) =>
      sum + (item._count?.attributeValueByAttributeId ?? 0),
    0
  );

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Attributes</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage product attributes and their available values.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 rounded-lg bg-[#D64E3D] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#bd4032]"
        >
          <Plus size={18} />
          Add Attribute
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "Total Attributes", value: attributes.length },
          { label: "Active Attributes", value: activeCount },
          { label: "Total Values", value: totalValues },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-gray-200 bg-white p-5"
          >
            <p className="text-sm text-gray-500">{item.label}</p>
            <p className="mt-2 text-2xl font-semibold text-gray-900">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Search and filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, slug or input type..."
            className={`${inputClass} pl-10`}
          />
        </div>

        <div className="flex items-center gap-2">
          <SlidersHorizontal size={17} className="text-gray-400" />
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className={inputClass}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
          {error}
          <button onClick={loadAttributes} className="ml-2 underline">
            Retry
          </button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-200 px-5 py-4">
          <h2 className="font-semibold text-gray-900">Attribute List</h2>
          <p className="mt-1 text-xs text-gray-500">
            {filtered.length} attributes found
          </p>
        </div>

        {loading ? (
          <div className="flex min-h-48 items-center justify-center">
            <Loader2 className="animate-spin text-[#D64E3D]" size={28} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Attribute</th>
                  <th className="px-5 py-3 font-medium">Input Type</th>
                  <th className="px-5 py-3 font-medium">Values</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filtered.map((attribute) => (
                  <tr key={attribute.id} className="hover:bg-gray-50/70">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FFF5F2] text-[#D64E3D]">
                          <Tags size={19} />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">
                            {attribute.name}
                          </p>
                          <p className="mt-0.5 text-xs text-gray-400">
                            {attribute.slug}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-md bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
                        {attribute.inputType}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {attribute._count?.attributeValueByAttributeId ?? 0}
                    </td>

                    <td className="px-5 py-4">
                      <button
                        onClick={() => toggleStatus(attribute)}
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          attribute.status
                            ? "bg-green-50 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {attribute.status ? "Active" : "Inactive"}
                      </button>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/dashboard/attributes/${attribute.id}`}
                          title="Manage values"
                          className="flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-2 text-xs text-gray-600 hover:border-[#D64E3D] hover:text-[#D64E3D]"
                        >
                          Values <ChevronRight size={14} />
                        </Link>

                        <button
                          onClick={() => openEditModal(attribute)}
                          title="Edit attribute"
                          className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:border-[#D64E3D] hover:text-[#D64E3D]"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => deleteAttribute(attribute)}
                          title="Delete attribute"
                          className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:border-red-300 hover:text-red-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-16 text-center">
                      <Tags size={32} className="mx-auto mb-3 text-gray-300" />
                      <p className="font-medium text-gray-700">
                        No attributes found
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        Create your first product attribute.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <h2 className="font-semibold text-gray-900">
                  {editing ? "Edit Attribute" : "Create Attribute"}
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Configure the attribute field.
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-5">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Attribute Name *
                </label>
                <input
                  {...register("name")}
                  placeholder="e.g. Color"
                  className={inputClass}
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Slug *
                </label>
                <input
                  {...register("slug")}
                  placeholder="color"
                  className={inputClass}
                />
                {errors.slug && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.slug.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Input Type *
                </label>
                <select {...register("inputType")} className={inputClass}>
                  <option value="select">Select</option>
                  <option value="text">Text</option>
                  <option value="number">Number</option>
                  <option value="color">Color</option>
                  <option value="checkbox">Checkbox</option>
                  <option value="radio">Radio</option>
                </select>
                {errors.inputType && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.inputType.message}
                  </p>
                )}
                <p className="mt-1 text-xs text-gray-400">
                  Stored as String in the Prisma schema.
                </p>
              </div>

              <label className="flex items-center justify-between rounded-lg bg-gray-50 p-3">
                <span className="text-sm text-gray-700">Active status</span>
                <input
                  type="checkbox"
                  {...register("status")}
                  className="h-4 w-4 accent-[#D64E3D]"
                />
              </label>

              <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm text-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-lg bg-[#D64E3D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#bd4032] disabled:opacity-60"
                >
                  {saving && <Loader2 size={16} className="animate-spin" />}
                  {editing ? "Update Attribute" : "Create Attribute"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
