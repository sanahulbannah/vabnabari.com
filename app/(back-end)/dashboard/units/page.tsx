"use client";

import { FormEvent, useEffect, useState } from "react";

const API_URL = `${process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api"}/units`;

type Unit = {
  id: string;
  name: string;
  symbol: string;
  dimension: string;
  conversionFactor: string | number | null;
  status: boolean;
  _count?: {
    productVariantByBaseUnitId: number;
    variantSellingUnitByUnitId: number;
    commissionRuleByCommissionUnitId: number;
  };
};

const emptyForm = {
  name: "",
  symbol: "",
  dimension: "",
  conversionFactor: "",
  status: true,
};

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#D64E3D]";

const buttonClass =
  "rounded-lg border border-gray-200 px-3 py-1.5 text-sm hover:bg-gray-50";

const primaryClass =
  "rounded-lg bg-[#D64E3D] px-4 py-2 text-sm font-medium text-white hover:bg-[#bd4032] disabled:opacity-60";

// shob API call ei function diye hoy
async function request(path: string, method = "GET", body?: object) {
  const response = await fetch(API_URL + path, {
    method: method,
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result.message || "Something went wrong");
  }

  return result.data ?? result;
}

function getErrorMessage(err: unknown) {
  if (err instanceof Error) return err.message;
  return "Something went wrong";
}

export default function UnitsPage() {
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dimensionFilter, setDimensionFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState("");
  const [form, setForm] = useState(emptyForm);

  async function loadUnits() {
    setLoading(true);
    setError("");

    try {
      const data = await request("");
      console.log("Units API response:", data);
      const list = Array.isArray(data)
        ? data
        : (data.units ?? data.items ?? data.data);

      if (!Array.isArray(list)) {
        throw new Error("Unit list was not found in the API response");
      }

      setUnits(list);
    } catch (err) {
      setError(getErrorMessage(err));
    }

    setLoading(false);
  }

  useEffect(() => {
    loadUnits();
  }, []);

  function changeForm(field: string, value: string | boolean) {
    setForm({ ...form, [field]: value });
  }

  function openCreate() {
    setEditId("");
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  }

  function openEdit(unit: Unit) {
    setEditId(unit.id);
    setForm({
      name: unit.name,
      symbol: unit.symbol,
      dimension: unit.dimension,
      conversionFactor: String(unit.conversionFactor ?? ""),
      status: unit.status,
    });
    setError("");
    setModalOpen(true);
  }

  async function saveUnit(event: FormEvent) {
    event.preventDefault();

    const data = {
      name: form.name.trim(),
      symbol: form.symbol.trim(),
      dimension: form.dimension.trim(),
      conversionFactor: form.conversionFactor.trim() || null,
      status: form.status,
    };

    if (!data.name || !data.symbol || !data.dimension) {
      setError("Name, symbol and dimension are required");
      return;
    }

    if (data.conversionFactor && Number(data.conversionFactor) <= 0) {
      setError("Conversion factor must be a positive number");
      return;
    }
    console.log(data);

    setSaving(true);
    setError("");

    try {
      if (editId) {
        await request("/" + editId, "PATCH", data);
      } else {
        await request("", "POST", data);
      }

      setModalOpen(false);
      await loadUnits();
    } catch (err) {
      setError(getErrorMessage(err));
    }

    setSaving(false);
  }

  // async function toggleStatus(unit: Unit) {
  //   try {
  //     await request("/" + unit.id, "PATCH", { status: !unit.status });
  //     await loadUnits();
  //   } catch (err) {
  //     alert(getErrorMessage(err));
  //   }
  // }

  async function deleteUnit(unit: Unit) {
    const used =
      (unit._count?.productVariantByBaseUnitId ?? 0) +
      (unit._count?.variantSellingUnitByUnitId ?? 0) +
      (unit._count?.commissionRuleByCommissionUnitId ?? 0);

    if (used > 0) {
      alert("This unit is being used. It cannot be deleted.");
      return;
    }

    if (!confirm(`Delete "${unit.name}"?`)) return;

    try {
      await request("/" + unit.id, "DELETE");
      await loadUnits();
    } catch (err) {
      alert(getErrorMessage(err));
    }
  }

  function matchesFilters(unit: Unit) {
    const text = `${unit.name} ${unit.symbol} ${unit.dimension}`.toLowerCase();

    if (!text.includes(search.toLowerCase())) return false;
    if (dimensionFilter !== "all" && unit.dimension !== dimensionFilter)
      return false;
    if (statusFilter === "active" && !unit.status) return false;
    if (statusFilter === "inactive" && unit.status) return false;

    return true;
  }

  const filteredUnits = units.filter(matchesFilters);
  const dimensions = [...new Set(units.map((unit) => unit.dimension))].sort();

  let activeCount = 0;
  let baseUsage = 0;
  let sellingUsage = 0;

  for (const unit of units) {
    if (unit.status) activeCount++;
    baseUsage += unit._count?.productVariantByBaseUnitId ?? 0;
    sellingUsage += unit._count?.variantSellingUnitByUnitId ?? 0;
  }

  const stats = [
    { label: "Total Units", value: units.length },
    { label: "Active Units", value: activeCount },
    { label: "Base Unit Usage", value: baseUsage },
    { label: "Selling Unit Usage", value: sellingUsage },
  ];

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Units</h1>
          <p className="text-sm text-gray-500">
            Manage measurement units used by products and selling options.
          </p>
        </div>
        <button type="button" onClick={openCreate} className={primaryClass}>
          + Add Unit
        </button>
      </div>

      {error && !modalOpen && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
          <button type="button" onClick={loadUnits} className="ml-2 underline">
            Retry
          </button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-gray-200 bg-white p-4"
          >
            <p className="text-sm text-gray-500">{item.label}</p>
            <p className="mt-2 text-2xl font-semibold text-gray-900">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, symbol or dimension..."
          className={inputClass}
        />

        <select
          value={dimensionFilter}
          onChange={(e) => setDimensionFilter(e.target.value)}
          className={inputClass}
        >
          <option value="all">All Dimensions</option>
          {dimensions.map((dimension) => (
            <option key={dimension} value={dimension}>
              {dimension}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={inputClass}
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        {loading ? (
          <p className="p-10 text-center text-gray-500">Loading...</p>
        ) : (
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-500">
              <tr>
                {[
                  "Unit",
                  "Symbol",
                  "Dimension",
                  "Conversion Factor",
                  "Usage",
                  "Actions",
                ].map((title) => (
                  <th key={title} className="px-4 py-3 font-medium">
                    {title}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {filteredUnits.map((unit) => (
                <tr key={unit.id}>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {unit.name}
                  </td>
                  <td className="px-4 py-3">{unit.symbol}</td>
                  <td className="px-4 py-3">{unit.dimension}</td>
                  <td className="px-4 py-3">{unit.conversionFactor ?? "—"}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    <p>Base: {unit._count?.productVariantByBaseUnitId ?? 0}</p>
                    <p>
                      Selling: {unit._count?.variantSellingUnitByUnitId ?? 0}
                    </p>
                    <p>
                      Commission:{" "}
                      {unit._count?.commissionRuleByCommissionUnitId ?? 0}
                    </p>
                  </td>
                  {/* <td className="px-4 py-3">
                    <button type="button" onClick={() => toggleStatus(unit)} className={buttonClass}>
                      {unit.status ? "Active" : "Inactive"}
                    </button>
                  </td> */}
                  <td className="space-x-2 px-4 py-3">
                    <button
                      type="button"
                      onClick={() => openEdit(unit)}
                      className={buttonClass}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteUnit(unit)}
                      className={buttonClass}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}

              {filteredUnits.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-gray-500">
                    No units found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Create / Edit modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={saveUnit}
            className="max-h-full w-full max-w-lg space-y-4 overflow-y-auto rounded-xl bg-white p-5"
          >
            <h2 className="font-semibold text-gray-900">
              {editId ? "Edit Unit" : "Create Unit"}
            </h2>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <label className="block text-sm">
              Unit Name *
              <input
                value={form.name}
                onChange={(e) => changeForm("name", e.target.value)}
                placeholder="e.g. Kilogram"
                className={inputClass}
              />
            </label>

            <label className="block text-sm">
              Symbol *
              <input
                value={form.symbol}
                onChange={(e) => changeForm("symbol", e.target.value)}
                placeholder="e.g. kg"
                className={inputClass}
              />
            </label>

            <label className="block text-sm">
              Dimension *
              <input
                value={form.dimension}
                onChange={(e) => changeForm("dimension", e.target.value)}
                placeholder="e.g. weight"
                className={inputClass}
              />
            </label>

            <label className="block text-sm">
              Conversion Factor
              <input
                type="number"
                step="any"
                min="0"
                value={form.conversionFactor}
                onChange={(e) => changeForm("conversionFactor", e.target.value)}
                placeholder="e.g. 1000"
                className={inputClass}
              />
            </label>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.status}
                onChange={(e) => changeForm("status", e.target.checked)}
              />
              Active
            </label>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className={buttonClass}
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className={primaryClass}>
                {saving ? "Saving..." : editId ? "Update Unit" : "Create Unit"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
