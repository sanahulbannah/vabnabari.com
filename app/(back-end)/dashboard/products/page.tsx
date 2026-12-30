"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Package,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  PackageX,
  SlidersHorizontal,
  Eye,
  Pencil,
  Trash2,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  Boxes,
  X,
} from "lucide-react";

type Product = {
  id: number | string;
  name: string;
  sku: string;
  category: string;
  type: "Simple" | "Variable";
  variants: number;
  price: number;
  stock: number;
  status: "Active" | "Inactive";
  date: string;
};

const money = (value: number) => `৳${value.toLocaleString("en-IN")}`;

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

type ApiVariant = {
  sku?: string;
  stockQuantity?: number | string;
  reservedQuantity?: number | string;
  variantSellingUnitByVariantId?: Array<{
    regularPrice?: number | string;
  }>;
};

type ApiProduct = {
  id: string | number;
  name: string;
  category?: { name?: string } | null;
  productType?: string;
  status?: boolean;
  createdAt?: string;
  productVariantByProductId?: ApiVariant[];
};

function mapProduct(product: ApiProduct): Product {
  const variants = product.productVariantByProductId ?? [];
  const sellingUnit = variants[0]?.variantSellingUnitByVariantId?.[0];

  const availableStock = variants.reduce((total, variant) => {
    const stockQuantity = Number(variant.stockQuantity ?? 0);
    const reservedQuantity = Number(variant.reservedQuantity ?? 0);

    return total + Math.max(0, stockQuantity - reservedQuantity);
  }, 0);

  return {
    id: String(product.id),
    name: product.name,
    sku: variants[0]?.sku ?? "-",
    category: product.category?.name ?? "-",
    type: product.productType === "variable" ? "Variable" : "Simple",
    variants: variants.length,
    price: Number(sellingUnit?.regularPrice ?? 0),
    stock: availableStock,
    status: product.status ? "Active" : "Inactive",
    date: product.createdAt
      ? new Date(product.createdAt).toLocaleDateString("bn-BD")
      : "-",
  };
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("সব ক্যাটাগরি");
  const [status, setStatus] = useState("সব স্ট্যাটাস");
  const [stock, setStock] = useState("সব স্টক");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Array<number | string>>([]);
  const [menuId, setMenuId] = useState<number | string | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [lowStockThreshold, setLowStockThreshold] = useState(5);
  const [detailProduct, setDetailProduct] = useState<Record<
    string,
    any
  > | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const pageSize = 6;

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const response = await fetch(`${API_URL}/settings`, {
          credentials: "include",
        });

        const result = await response.json();

        if (!response.ok) return;

        const data =
          result.settings || result.data?.settings || result.data || result;

        const threshold = Number(data.lowStockThreshold);

        if (Number.isInteger(threshold) && threshold >= 0) {
          setLowStockThreshold(threshold);
        }
      } catch (error) {
        console.error("Settings load error:", error);
      }
    };

    const loadProducts = async () => {
      try {
        setLoading(true);
        setLoadError("");

        const response = await fetch(`${API_URL}/products`, {
          credentials: "include",
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Products load করা যায়নি");
        }

        setProducts((result.data ?? []).map(mapProduct));
      } catch (error) {
        setLoadError(
          error instanceof Error ? error.message : "Products load করা যায়নি",
        );
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
    loadProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    const result = products.filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        product.sku.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        category === "সব ক্যাটাগরি" || product.category === category;

      const matchesStatus =
        status === "সব স্ট্যাটাস" || product.status === status;

      const matchesStock =
        stock === "সব স্টক" ||
        (stock === "স্টক আছে" && product.stock > lowStockThreshold) ||
        (stock === "কম স্টক" &&
          product.stock > 0 &&
          product.stock <= lowStockThreshold) ||
        (stock === "স্টক শেষ" && product.stock === 0);

      return matchesSearch && matchesCategory && matchesStatus && matchesStock;
    });

    return result.sort((a, b) => {
      const aId = Number(a.id);
      const bId = Number(b.id);

      return sortAsc ? bId - aId : aId - bId;
    });
  }, [products, search, category, status, stock, sortAsc, lowStockThreshold]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));

  const currentProducts = filteredProducts.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );

  const activeCount = products.filter((p) => p.status === "Active").length;

  const inactiveCount = products.filter((p) => p.status === "Inactive").length;

  const lowStockCount = products.filter(
    (p) => p.stock > 0 && p.stock <= lowStockThreshold,
  ).length;

  const outOfStockCount = products.filter((p) => p.stock === 0).length;

  const toggleSelect = (id: number | string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleAll = () => {
    const ids = currentProducts.map((p) => p.id);

    const allSelected = ids.every((id) => selected.includes(id));

    setSelected((prev) =>
      allSelected
        ? prev.filter((id) => !ids.includes(id))
        : [...new Set([...prev, ...ids])],
    );
  };

  const toggleStatus = (id: number | string) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              status: p.status === "Active" ? "Inactive" : "Active",
            }
          : p,
      ),
    );

    setMenuId(null);
  };

  const deleteProduct = (id: number | string) => {
    if (!window.confirm("আপনি কি পণ্যটি ট্র্যাশে পাঠাতে চান?")) {
      return;
    }

    setProducts((prev) => prev.filter((p) => p.id !== id));

    setSelected((prev) => prev.filter((item) => item !== id));

    setMenuId(null);
  };

  const openProductDetails = async (id: number | string) => {
    setMenuId(null);
    setDetailProduct(null);
    setDetailError("");
    setDetailLoading(true);

    try {
      const response = await fetch(`${API_URL}/products/${id}`, {
        credentials: "include",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "পণ্যের তথ্য পাওয়া যায়নি");
      }

      const product =
        result.data?.product || result.data || result.product || result;

      setDetailProduct(product);
    } catch (error) {
      setDetailError(
        error instanceof Error ? error.message : "পণ্যের তথ্য পাওয়া যায়নি",
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setCategory("সব ক্যাটাগরি");
    setStatus("সব স্ট্যাটাস");
    setStock("সব স্টক");
    setPage(1);
  };

  const selectClass =
    "h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none transition focus:border-[#D64E3D] focus:ring-2 focus:ring-[#D64E3D]/10";

  return (
    <div className="min-h-screen bg-[#F8F8F8] p-4 md:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 flex items-center gap-2 text-sm text-gray-400">
            <span>ড্যাশবোর্ড</span>
            <span>/</span>
            <span className="text-[#D64E3D]">পণ্যসমূহ</span>
          </div>

          <h1 className="text-2xl font-bold text-gray-900">সকল পণ্য</h1>

          <p className="mt-1 text-sm text-gray-500">
            আপনার সকল পণ্য এখান থেকে পরিচালনা করুন।
          </p>
        </div>

        <Link
          href="/dashboard/products/create"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#D64E3D] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#BD4032]"
        >
          <Plus size={19} />
          নতুন পণ্য যোগ করুন
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <SummaryCard
          title="মোট পণ্য"
          value={products.length}
          icon={<Package size={21} />}
          color="red"
        />

        <SummaryCard
          title="সক্রিয় পণ্য"
          value={activeCount}
          icon={<CheckCircle2 size={21} />}
          color="green"
        />

        <SummaryCard
          title="নিষ্ক্রিয় পণ্য"
          value={inactiveCount}
          icon={<XCircle size={21} />}
          color="gray"
        />

        <SummaryCard
          title="কম স্টক"
          value={lowStockCount}
          icon={<AlertTriangle size={21} />}
          color="orange"
        />

        <SummaryCard
          title="স্টক শেষ"
          value={outOfStockCount}
          icon={<PackageX size={21} />}
          color="red"
        />
      </div>

      {/* Product Table Container */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {/* Table Header */}
        <div className="flex flex-col justify-between gap-3 border-b border-gray-100 p-4 md:flex-row md:items-center">
          <div>
            <h2 className="font-bold text-gray-800">পণ্যের তালিকা</h2>

            <p className="mt-1 text-xs text-gray-400">
              মোট {filteredProducts.length} টি পণ্য পাওয়া গেছে
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setSortAsc((prev) => !prev)}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-gray-200 px-3 text-sm text-gray-600 hover:bg-gray-50"
            >
              <ArrowUpDown size={15} />
              সাজান
            </button>

            <button
              onClick={clearFilters}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-gray-200 px-3 text-sm text-gray-600 hover:bg-gray-50"
            >
              <SlidersHorizontal size={15} />
              ফিল্টার রিসেট
            </button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="grid grid-cols-1 gap-3 border-b border-gray-100 bg-[#FAFAFA] p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              placeholder="পণ্যের নাম অথবা SKU দিয়ে খুঁজুন..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-lg border border-gray-200 bg-white pl-10 pr-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#D64E3D] focus:ring-2 focus:ring-[#D64E3D]/10"
            />
          </div>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className={selectClass}
          >
            <option>সব ক্যাটাগরি</option>
            <option>পাঞ্জাবি</option>
            <option>শাড়ি</option>
            <option>বাচ্চাদের পোশাক</option>
            <option>মুদি পণ্য</option>
            <option>গ্যাজেট</option>
            <option>বই</option>
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className={selectClass}
          >
            <option>সব স্ট্যাটাস</option>
            <option value="Active">সক্রিয়</option>
            <option value="Inactive">নিষ্ক্রিয়</option>
          </select>

          <select
            value={stock}
            onChange={(e) => {
              setStock(e.target.value);
              setPage(1);
            }}
            className={selectClass}
          >
            <option>সব স্টক</option>
            <option>স্টক আছে</option>
            <option>কম স্টক</option>
            <option>স্টক শেষ</option>
          </select>
        </div>

        {/* Selected Products */}
        {selected.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-red-100 bg-[#FFF5F2] px-4 py-3">
            <p className="text-sm font-medium text-[#D64E3D]">
              {selected.length} টি পণ্য নির্বাচন করা হয়েছে
            </p>

            <button
              onClick={() => setSelected([])}
              className="flex items-center gap-1 text-xs text-gray-500 hover:text-red-500"
            >
              <X size={14} />
              নির্বাচন বাতিল
            </button>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left">
            <thead>
              <tr className="border-b border-gray-100 bg-[#FAFAFA] text-xs font-semibold text-gray-500">
                <th className="w-12 px-4 py-4">
                  <input
                    type="checkbox"
                    checked={
                      currentProducts.length > 0 &&
                      currentProducts.every((p) => selected.includes(p.id))
                    }
                    onChange={toggleAll}
                    className="h-4 w-4 accent-[#D64E3D]"
                  />
                </th>

                <th className="px-4 py-4">পণ্যের নাম</th>
                <th className="px-4 py-4">ক্যাটাগরি</th>
                <th className="px-4 py-4">ধরন</th>
                <th className="px-4 py-4">ভ্যারিয়েন্ট</th>
                <th className="px-4 py-4">মূল্য</th>
                <th className="px-4 py-4">স্টক</th>
                <th className="px-4 py-4">স্ট্যাটাস</th>
                <th className="px-4 py-4">তারিখ</th>
                <th className="px-4 py-4 text-right">অ্যাকশন</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {(loading || loadError) && (
                <tr>
                  <td
                    colSpan={10}
                    className="px-4 py-16 text-center text-sm text-gray-500"
                  >
                    {loading ? "Products load হচ্ছে..." : loadError}
                  </td>
                </tr>
              )}

              {!loading &&
                !loadError &&
                currentProducts.map((product) => (
                  <tr
                    key={product.id}
                    className={`transition hover:bg-[#FFF9F7] ${
                      selected.includes(product.id) ? "bg-[#FFF5F2]/60" : ""
                    }`}
                  >
                    <td className="px-4 py-4">
                      <input
                        type="checkbox"
                        checked={selected.includes(product.id)}
                        onChange={() => toggleSelect(product.id)}
                        className="h-4 w-4 accent-[#D64E3D]"
                      />
                    </td>

                    {/* Product */}
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FFF0EC] text-[#D64E3D]">
                          <Package size={20} />
                        </div>

                        <div>
                          <p className="text-sm font-semibold text-gray-800">
                            {product.name}
                          </p>

                          <p className="mt-1 text-xs text-gray-400">
                            SKU: {product.sku}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="px-4 py-4">
                      <span className="text-sm text-gray-600">
                        {product.category}
                      </span>
                    </td>

                    {/* Type */}
                    <td className="px-4 py-4">
                      <span className="rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-600">
                        {product.type === "Variable" ? "ভ্যারিয়েবল" : "সিম্পল"}
                      </span>
                    </td>

                    {/* Variants */}
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5 text-sm text-gray-600">
                        <Boxes size={15} className="text-gray-400" />
                        {product.variants}
                      </div>
                    </td>

                    {/* Price */}
                    <td className="px-4 py-4">
                      <span className="text-sm font-semibold text-gray-800">
                        {money(product.price)}
                      </span>
                    </td>

                    {/* Available Stock */}
                    <td className="px-4 py-4">
                      {product.stock === 0 ? (
                        <StockBadge label="স্টক শেষ" color="red" />
                      ) : product.stock <= lowStockThreshold ? (
                        <StockBadge
                          label={`${product.stock} টি (কম)`}
                          color="orange"
                        />
                      ) : (
                        <StockBadge
                          label={`${product.stock} টি`}
                          color="green"
                        />
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                          product.status === "Active"
                            ? "bg-green-50 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            product.status === "Active"
                              ? "bg-green-500"
                              : "bg-gray-400"
                          }`}
                        />

                        {product.status === "Active" ? "সক্রিয়" : "নিষ্ক্রিয়"}
                      </span>
                    </td>

                    {/* Date */}
                    <td className="px-4 py-4">
                      <span className="whitespace-nowrap text-xs text-gray-500">
                        {product.date}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="relative px-4 py-4 text-right">
                      <button
                        onClick={() =>
                          setMenuId(menuId === product.id ? null : product.id)
                        }
                        className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-[#D64E3D]"
                      >
                        <MoreVertical size={18} />
                      </button>

                      {menuId === product.id && (
                        <div className="absolute right-10 top-10 z-30 w-48 rounded-xl border border-gray-100 bg-white p-1.5 text-left shadow-xl">
                          <button
                            onClick={() => openProductDetails(product.id)}
                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
                          >
                            <Eye size={15} />
                            পণ্য দেখুন
                          </button>

                          <Link
                            href={`/dashboard/products/${product.id}/edit`}
                            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
                          >
                            <Pencil size={15} />
                            সম্পাদনা করুন
                          </Link>

                          <button
                            onClick={() => toggleStatus(product.id)}
                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-50"
                          >
                            {product.status === "Active" ? (
                              <XCircle size={15} />
                            ) : (
                              <CheckCircle2 size={15} />
                            )}

                            {product.status === "Active"
                              ? "নিষ্ক্রিয় করুন"
                              : "সক্রিয় করুন"}
                          </button>

                          <button
                            onClick={() => deleteProduct(product.id)}
                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-500 hover:bg-red-50"
                          >
                            <Trash2 size={15} />
                            ট্র্যাশে পাঠান
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}

              {currentProducts.length === 0 && !loading && !loadError && (
                <tr>
                  <td colSpan={10} className="px-4 py-16 text-center">
                    <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF0EC] text-[#D64E3D]">
                      <Package size={25} />
                    </div>

                    <p className="font-semibold text-gray-700">
                      কোনো পণ্য পাওয়া যায়নি
                    </p>

                    <p className="mt-1 text-sm text-gray-400">
                      অন্য কোনো নাম বা ফিল্টার দিয়ে চেষ্টা করুন।
                    </p>

                    <button
                      onClick={clearFilters}
                      className="mt-3 text-sm font-semibold text-[#D64E3D]"
                    >
                      ফিল্টার রিসেট করুন
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 px-4 py-4 sm:flex-row">
          <p className="text-xs text-gray-500">
            মোট {filteredProducts.length} টি পণ্যের মধ্যে{" "}
            {filteredProducts.length === 0 ? 0 : (page - 1) * pageSize + 1}
            {" - "}
            {Math.min(page * pageSize, filteredProducts.length)} টি দেখানো হচ্ছে
          </p>

          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={17} />
            </button>

            <span className="flex h-9 min-w-9 items-center justify-center rounded-lg bg-[#D64E3D] px-3 text-sm font-semibold text-white">
              {page}
            </span>

            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>

      {/* Product Details Modal */}
      {detailLoading || detailError || detailProduct ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm">
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  পণ্যের বিস্তারিত
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  নির্বাচিত পণ্যের সম্পূর্ণ তথ্য
                </p>
              </div>

              <button
                onClick={() => {
                  setDetailProduct(null);
                  setDetailError("");
                }}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="overflow-y-auto p-5">
              {detailLoading ? (
                <p className="py-12 text-center text-sm text-gray-500">
                  পণ্যের তথ্য লোড হচ্ছে...
                </p>
              ) : detailError ? (
                <p className="py-12 text-center text-sm text-red-500">
                  {detailError}
                </p>
              ) : detailProduct ? (
                <DetailValue value={detailProduct} />
              ) : null}
            </div>

            {detailProduct && (
              <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-4">
                <button
                  onClick={() => setDetailProduct(null)}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
                >
                  বন্ধ করুন
                </button>

                <Link
                  href={`/dashboard/products/${detailProduct.id}/edit`}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#D64E3D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#BD4032]"
                >
                  <Pencil size={15} />
                  সম্পাদনা করুন
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}

      <p className="mt-5 text-center text-xs text-gray-400">
        © Vabna Bari - পণ্য ব্যবস্থাপনা
      </p>
    </div>
  );
}

// Summary Card
function SummaryCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: "red" | "green" | "gray" | "orange";
}) {
  const styles = {
    red: "bg-[#FFF0EC] text-[#D64E3D]",
    green: "bg-green-50 text-green-600",
    gray: "bg-gray-100 text-gray-500",
    orange: "bg-orange-50 text-orange-500",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-500">{title}</p>

        <div
          className={`flex h-10 w-10 items-center justify-center rounded-lg ${styles[color]}`}
        >
          {icon}
        </div>
      </div>

      <h3 className="mt-4 text-2xl font-bold text-gray-900">
        {value.toLocaleString("en-IN")}
      </h3>
    </div>
  );
}

// Stock Badge
function StockBadge({
  label,
  color,
}: {
  label: string;
  color: "red" | "green" | "orange";
}) {
  const styles = {
    red: "bg-red-50 text-red-600",
    green: "bg-green-50 text-green-700",
    orange: "bg-orange-50 text-orange-600",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium ${styles[color]}`}
    >
      {label}
    </span>
  );
}

// Product Details Value
function DetailValue({ value, label }: { value: any; label?: string }) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (Array.isArray(value)) {
    return (
      <div className="space-y-3">
        {label && (
          <h3 className="border-b border-gray-100 pb-2 text-sm font-bold text-gray-800">
            {label}
          </h3>
        )}

        {value.length === 0 ? (
          <p className="text-sm text-gray-400">কোনো তথ্য নেই</p>
        ) : (
          value.map((item, index) => (
            <div
              key={index}
              className="rounded-xl border border-gray-100 bg-gray-50 p-3"
            >
              <DetailValue
                value={item}
                label={`${label || "তথ্য"} ${index + 1}`}
              />
            </div>
          ))
        )}
      </div>
    );
  }

  if (typeof value === "object") {
    return (
      <div className="space-y-3">
        {label && (
          <h3 className="border-b border-gray-100 pb-2 text-sm font-bold text-gray-800">
            {label}
          </h3>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {Object.entries(value).map(([key, item]) => (
            <div
              key={key}
              className="min-w-0 rounded-lg border border-gray-100 p-3"
            >
              <p className="mb-1 text-xs font-medium text-gray-400">
                {key.replace(/([A-Z])/g, " $1")}
              </p>

              <DetailValue value={item} label={key} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (typeof value === "boolean") {
    return (
      <p className="break-words text-sm text-gray-700">
        {value ? "হ্যাঁ" : "না"}
      </p>
    );
  }

  if (
    typeof value === "string" &&
    /^https?:\/\//i.test(value) &&
    /image|photo|url/i.test(label || "")
  ) {
    return (
      <a
        href={value}
        target="_blank"
        rel="noreferrer"
        className="text-sm text-blue-600 underline"
      >
        ছবি দেখুন
      </a>
    );
  }

  return <p className="break-words text-sm text-gray-700">{String(value)}</p>;
}
