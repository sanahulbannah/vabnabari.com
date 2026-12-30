
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  X,
  Loader2,
  Tags,
} from "lucide-react";

const valueSchema = z.object({
  value: z.string().min(1, "Value is required"),
  colorCode: z.string().optional().refine(
    (value) => !value || /^#[0-9A-Fa-f]{6}$/.test(value),
    "Use a valid hex color, e.g. #000000"
  ),
  sortOrder: z.coerce.number().int().min(0),
});

type ValueForm = z.infer<typeof valueSchema>;

type AttributeValue = {
  id: string;
  attributeId: string;
  value: string;
  colorCode: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

type Attribute = {
  id: string;
  name: string;
  slug: string;
  inputType: string;
  status: boolean;
};

const inputClass =
  "w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#D64E3D] focus:ring-2 focus:ring-[#D64E3D]/10";

export default function AttributeDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const attributeId = params.id;

  const [attribute, setAttribute] = useState<Attribute | null>(null);
  const [values, setValues] = useState<AttributeValue[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AttributeValue | null>(null);
  const [search, setSearch] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<ValueForm>({
    resolver: zodResolver(valueSchema) as never,
    defaultValues: {
      value: "",
      colorCode: "",
      sortOrder: 0,
    },
  });

  const colorCode = watch("colorCode");

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [attributeResponse, valuesResponse] = await Promise.all([
        fetch(`/api/attributes/${attributeId}`),
        fetch(`/api/attributes/${attributeId}/values`),
      ]);

      const attributeResult = await attributeResponse.json();
      const valuesResult = await valuesResponse.json();

      if (!attributeResponse.ok) {
        throw new Error(attributeResult.message || "Attribute not found");
      }

      if (!valuesResponse.ok) {
        throw new Error(valuesResult.message || "Failed to load values");
      }

      setAttribute(attributeResult.data ?? attributeResult);
      setValues(valuesResult.data ?? valuesResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (attributeId) loadData();
  }, [attributeId]);

  function openCreate() {
    setEditing(null);
    reset({ value: "", colorCode: "", sortOrder: 0 });
    setModalOpen(true);
  }

  function openEdit(item: AttributeValue) {
    setEditing(item);
    reset({
      value: item.value,
      colorCode: item.colorCode ?? "",
      sortOrder: item.sortOrder,
    });
    setModalOpen(true);
  }

  async function onSubmit(form: ValueForm) {
    setSaving(true);
    setError("");

    const payload = {
      value: form.value,
      colorCode: form.colorCode || null,
      sortOrder: form.sortOrder,
    };

    try {
      const response = await fetch(
        editing
          ? `/api/attribute-values/${editing.id}`
          : `/api/attributes/${attributeId}/values`,
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to save value");
      }

      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  async function deleteValue(item: AttributeValue) {
    if (!confirm(`Delete value "${item.value}"?`)) return;

    const response = await fetch(`/api/attribute-values/${item.id}`, {
      method: "DELETE",
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      alert(result.message || "Unable to delete value");
      return;
    }

    setValues((prev) => prev.filter((value) => value.id !== item.id));
  }

  const filteredValues = values
    .filter((item) =>
      item.value.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="animate-spin text-[#D64E3D]" size={28} />
      </div>
    );
  }

  if (!attribute) {
    return (
      <div className="p-6">
        <p className="text-sm text-red-500">
          {error || "Attribute not found"}
        </p>
        <Link
          href="/dashboard/attributes"
          className="mt-3 inline-block text-sm text-[#D64E3D]"
        >
          Back to attributes
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <Link
          href="/dashboard/attributes"
          className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-[#D64E3D]"
        >
          <ArrowLeft size={16} />
          Back to Attributes
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              {attribute.name}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage values for this attribute.
            </p>
          </div>

          <button
            onClick={openCreate}
            className="flex items-center gap-2 rounded-lg bg-[#D64E3D] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#bd4032]"
          >
            <Plus size={18} />
            Add Value
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Attribute information */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs text-gray-500">Attribute Name</p>
          <p className="mt-2 font-semibold text-gray-900">{attribute.name}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs text-gray-500">Input Type</p>
          <p className="mt-2 font-semibold text-gray-900">
            {attribute.inputType}
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-xs text-gray-500">Total Values</p>
          <p className="mt-2 font-semibold text-gray-900">{values.length}</p>
        </div>
      </div>

      {/* Values */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-gray-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-gray-900">Attribute Values</h2>
            <p className="mt-1 text-xs text-gray-500">
              Values linked to {attribute.name}
            </p>
          </div>

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search values..."
            className={`${inputClass} sm:max-w-xs`}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-3 font-medium">Value</th>
                <th className="px-5 py-3 font-medium">Color Code</th>
                <th className="px-5 py-3 font-medium">Sort Order</th>
                <th className="px-5 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {filteredValues.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50/70">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      {item.colorCode && (
                        <span
                          className="h-6 w-6 rounded-full border border-gray-200"
                          style={{ backgroundColor: item.colorCode }}
                        />
                      )}
                      <span className="font-medium text-gray-800">
                        {item.value}
                      </span>
                    </div>
                  </td>

                  <td className="px-5 py-4 text-gray-500">
                    {item.colorCode ?? "—"}
                  </td>

                  <td className="px-5 py-4 text-gray-600">
                    {item.sortOrder}
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => openEdit(item)}
                        className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:border-[#D64E3D] hover:text-[#D64E3D]"
                        title="Edit value"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        onClick={() => deleteValue(item)}
                        className="rounded-lg border border-gray-200 p-2 text-gray-500 hover:border-red-300 hover:text-red-600"
                        title="Delete value"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredValues.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-16 text-center">
                    <Tags size={30} className="mx-auto mb-3 text-gray-300" />
                    <p className="font-medium text-gray-700">No values found</p>
                    <p className="mt-1 text-xs text-gray-400">
                      Add the first value for this attribute.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Value modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <h2 className="font-semibold text-gray-900">
                {editing ? "Edit Value" : "Add Attribute Value"}
              </h2>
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
                  Value *
                </label>
                <input
                  {...register("value")}
                  placeholder="e.g. Red, Blue, Small"
                  className={inputClass}
                />
                {errors.value && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.value.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Color Code (Optional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={colorCode || "#D64E3D"}
                    onChange={(event) => {
                      reset((current) => ({
                        ...current,
                        colorCode: event.target.value,
                      }));
                    }}
                    className="h-11 w-12 cursor-pointer rounded-lg border border-gray-200 p-1"
                  />
                  <input
                    {...register("colorCode")}
                    placeholder="#D64E3D"
                    className={inputClass}
                  />
                </div>
                {errors.colorCode && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.colorCode.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Sort Order
                </label>
                <input
                  type="number"
                  min="0"
                  {...register("sortOrder")}
                  className={inputClass}
                />
                {errors.sortOrder && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.sortOrder.message}
                  </p>
                )}
              </div>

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
                  {editing ? "Update Value" : "Save Value"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
