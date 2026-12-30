/* eslint-disable react-hooks/purity */

"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  LayoutTemplate,
  Image as ImageIcon,
  Search,
  Plus,
  Pencil,
  Trash2,
  Eye,
  X,
  CheckCircle2,
  Globe,
  Layers3,
  ChevronRight,
  ExternalLink,
  Save,
  AlertTriangle,
  MonitorSmartphone,
  Tag,
  ShoppingBag,
  ToggleLeft,
  ToggleRight,
  Upload,
  Loader2,
  GripVertical,
} from "lucide-react";

type ContentType =
  | "banner"
  | "promo"
  | "service"
  | "category"
  | "flashSale"
  | "featured"
  | "promoBanner"
  | "newArrivals";

type ContentStatus = "published" | "draft";

type ContentItem = {
  id: string;
  type: ContentType;
  title: string;
  subtitle: string;
  content: string;
  imageUrl: string;
  imagePublicId: string;
  buttonText: string;
  buttonUrl: string;
  status: ContentStatus;
  enabled: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

const typeLabels: Record<ContentType, string> = {
  banner: "হোমপেজ স্লাইডার",
  promo: "প্রোমো কার্ড",
  service: "সার্ভিস হাইলাইট",
  category: "Shop By Category",
  flashSale: "Flash Sale",
  featured: "Featured Products",
  promoBanner: "প্রমোশনাল ব্যানার",
  newArrivals: "New Arrivals",
};

const contentSchema = z.object({
  type: z.enum([
    "banner",
    "promo",
    "service",
    "category",
    "flashSale",
    "featured",
    "promoBanner",
    "newArrivals",
  ]),
  title: z.string().trim().min(2, "শিরোনাম কমপক্ষে ২ অক্ষরের হতে হবে।"),
  subtitle: z.string().optional(),
  content: z.string().optional(),
  imageUrl: z.string().optional(),
  imagePublicId: z.string().optional(),
  buttonText: z.string().optional(),
  buttonUrl: z.string().optional(),
  status: z.enum(["published", "draft"]),
  sortOrder: z.coerce.number().int().min(0),
});

type ContentForm = z.infer<typeof contentSchema>;

const tabs = [
  { id: "all", label: "সব কনটেন্ট", icon: Layers3 },
  { id: "banner", label: "স্লাইডার", icon: ImageIcon },
  { id: "promo", label: "প্রোমো কার্ড", icon: Tag },
  { id: "service", label: "সার্ভিস", icon: CheckCircle2 },
  { id: "category", label: "ক্যাটাগরি", icon: ShoppingBag },
  { id: "flashSale", label: "Flash Sale", icon: Tag },
  { id: "featured", label: "Featured", icon: LayoutTemplate },
  { id: "promoBanner", label: "Promo Banner", icon: ImageIcon },
  { id: "newArrivals", label: "New Arrivals", icon: ShoppingBag },
] as const;

type TabType = "all" | ContentType;

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#D64E3D] focus:ring-2 focus:ring-[#D64E3D]/10";

function TypeIcon({ type }: { type: ContentType }) {
  const Icon = {
    banner: ImageIcon,
    promo: Tag,
    service: CheckCircle2,
    category: ShoppingBag,
    flashSale: Tag,
    featured: LayoutTemplate,
    promoBanner: ImageIcon,
    newArrivals: ShoppingBag,
  }[type];

  return <Icon size={18} />;
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  return "কোনো একটি সমস্যা হয়েছে। আবার চেষ্টা করুন।";
}

async function getResponseData(res: Response) {
  const text = await res.text();

  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

function normalizeContent(item: any): ContentItem {
  return {
    id: String(item.id || ""),
    type: item.type as ContentType,
    title: item.title || "",
    subtitle: item.subtitle || "",
    content: item.content || "",
    imageUrl: item.imageUrl || "",
    imagePublicId: item.imagePublicId || "",
    buttonText: item.buttonText || "",
    buttonUrl: item.buttonUrl || "",
    status: item.status === "published" ? "published" : "draft",
    enabled: item.enabled ?? true,
    sortOrder: Number(item.sortOrder || 0),
    createdAt: item.createdAt || "",
    updatedAt: item.updatedAt || "",
  };
}

export default function WebsiteContentPage() {
  const [content, setContent] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [activeTab, setActiveTab] = useState<TabType>("all");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ContentStatus>(
    "all",
  );

  const [modal, setModal] = useState<"form" | "delete" | "preview" | null>(
    null,
  );

  const [editingItem, setEditingItem] = useState<ContentItem | null>(null);
  const [selectedItem, setSelectedItem] = useState<ContentItem | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState<"success" | "error">("success");

  const [uploading, setUploading] = useState(false);

  const form = useForm<ContentForm>({
    resolver: zodResolver(contentSchema) as never,
    defaultValues: {
      type: "banner",
      title: "",
      subtitle: "",
      content: "",
      imageUrl: "",
      imagePublicId: "",
      buttonText: "",
      buttonUrl: "",
      status: "draft",
      sortOrder: 0,
    },
  });

  function toast(message: string, type: "success" | "error" = "success") {
    setNotice(message);
    setNoticeType(type);

    window.setTimeout(() => {
      setNotice("");
    }, 2600);
  }

  async function loadContent() {
    try {
      setLoading(true);

      const res = await fetch(`${API_URL}/website-content`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      const data = await getResponseData(res);

      if (!res.ok) {
        throw new Error(data.message || "কনটেন্ট লোড করা যায়নি।");
      }

      const contents = Array.isArray(data)
        ? data
        : Array.isArray(data.data)
          ? data.data
          : [];

      setContent(contents.map(normalizeContent));
    } catch (error) {
      toast(getErrorMessage(error), "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadContent();
  }, []);

  const filteredContent = useMemo(() => {
    return content
      .filter((item) => {
        const matchesTab = activeTab === "all" || item.type === activeTab;

        const matchesStatus =
          statusFilter === "all" || item.status === statusFilter;

        const searchText = search.toLowerCase();

        const matchesSearch =
          item.title.toLowerCase().includes(searchText) ||
          item.content.toLowerCase().includes(searchText) ||
          item.subtitle.toLowerCase().includes(searchText);

        return matchesTab && matchesStatus && matchesSearch;
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [content, activeTab, statusFilter, search]);

  const publishedCount = content.filter(
    (item) => item.status === "published",
  ).length;

  const draftCount = content.filter((item) => item.status === "draft").length;

  const enabledCount = content.filter((item) => item.enabled).length;

  async function uploadImage(file: File) {
    if (!file.type.startsWith("image/")) {
      toast("শুধুমাত্র ছবি আপলোড করতে পারবেন।", "error");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setUploading(true);

      const res = await fetch(`${API_URL}/upload`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      const data = await getResponseData(res);

      if (!res.ok) {
        throw new Error(data.message || "ছবি আপলোড করা যায়নি।");
      }

      const imageUrl =
        data.url ||
        data.data?.url ||
        data.secure_url ||
        data.data?.secure_url ||
        data.imageUrl ||
        data.data?.imageUrl;

      const publicId =
        data.public_id ||
        data.publicId ||
        data.data?.public_id ||
        data.data?.publicId ||
        data.imagePublicId ||
        data.data?.imagePublicId;

      if (!imageUrl || !publicId) {
        throw new Error(
          "Upload API থেকে image URL অথবা public ID পাওয়া যায়নি।",
        );
      }

      form.setValue("imageUrl", imageUrl, {
        shouldDirty: true,
        shouldValidate: true,
      });

      form.setValue("imagePublicId", publicId, {
        shouldDirty: true,
      });

      toast("ছবি সফলভাবে আপলোড হয়েছে।");
    } catch (error) {
      toast(getErrorMessage(error), "error");
    } finally {
      setUploading(false);
    }
  }

  async function destroyImage(publicId: string) {
    if (!publicId) return;

    const res = await fetch(`${API_URL}/destroy`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
        public_id: publicId,
      }),
    });

    const data = await getResponseData(res);

    if (!res.ok) {
      throw new Error(data.message || "ছবি মুছে ফেলা যায়নি।");
    }
  }

  function removeImage() {
    form.setValue("imageUrl", "", {
      shouldDirty: true,
      shouldValidate: true,
    });

    form.setValue("imagePublicId", "", {
      shouldDirty: true,
    });

    toast("ছবি সরানো হয়েছে। সংরক্ষণ করলে পরিবর্তন কার্যকর হবে।");
  }

  function openCreate() {
    setEditingItem(null);

    form.reset({
      type: activeTab !== "all" ? activeTab : "banner",
      title: "",
      subtitle: "",
      content: "",
      imageUrl: "",
      imagePublicId: "",
      buttonText: "",
      buttonUrl: "",
      status: "draft",
      sortOrder: 0,
    });

    setModal("form");
  }

  function openEdit(item: ContentItem) {
    setEditingItem(item);

    form.reset({
      type: item.type,
      title: item.title,
      subtitle: item.subtitle || "",
      content: item.content || "",
      imageUrl: item.imageUrl || "",
      imagePublicId: item.imagePublicId || "",
      buttonText: item.buttonText || "",
      buttonUrl: item.buttonUrl || "",
      status: item.status,
      sortOrder: item.sortOrder,
    });

    setModal("form");
  }

  function closeForm() {
    if (saving || uploading) return;

    setModal(null);
    setEditingItem(null);
    form.reset();
  }

  async function saveContent(values: ContentForm) {
    const oldPublicId = editingItem?.imagePublicId || "";
    const newPublicId = values.imagePublicId || "";

    const body = {
      type: values.type,
      title: values.title.trim(),
      subtitle: values.subtitle || "",
      content: values.content || "",
      imageUrl: values.imageUrl || "",
      imagePublicId: newPublicId,
      buttonText: values.buttonText || "",
      buttonUrl: values.buttonUrl || "",
      status: values.status,
      sortOrder: Number(values.sortOrder),
      enabled: editingItem?.enabled ?? true,
    };

    try {
      setSaving(true);

      const url = editingItem
        ? `${API_URL}/website-content/${editingItem.id}`
        : `${API_URL}/website-content`;

      const res = await fetch(url, {
        method: editingItem ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(body),
      });

      const data = await getResponseData(res);

      if (!res.ok) {
        throw new Error(data.message || "কনটেন্ট সংরক্ষণ করা যায়নি।");
      }

      let imageDeleteFailed = false;

      if (oldPublicId && oldPublicId !== newPublicId) {
        try {
          await destroyImage(oldPublicId);
        } catch {
          imageDeleteFailed = true;
        }
      }

      await loadContent();

      setModal(null);
      setEditingItem(null);
      form.reset();

      if (imageDeleteFailed) {
        toast(
          "কনটেন্ট সংরক্ষণ হয়েছে, কিন্তু পুরোনো ছবিটি মুছে ফেলা যায়নি।",
          "error",
        );
      } else {
        toast(
          editingItem ? "কনটেন্ট আপডেট হয়েছে।" : "নতুন কনটেন্ট তৈরি হয়েছে।",
        );
      }
    } catch (error) {
      toast(getErrorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(item: ContentItem) {
    const newStatus: ContentStatus =
      item.status === "published" ? "draft" : "published";

    try {
      const res = await fetch(`${API_URL}/website-content/${item.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          status: newStatus,
        }),
      });

      const data = await getResponseData(res);

      if (!res.ok) {
        throw new Error(data.message || "স্ট্যাটাস পরিবর্তন করা যায়নি।");
      }

      setContent((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, status: newStatus } : row,
        ),
      );

      toast(
        newStatus === "published"
          ? "কনটেন্ট প্রকাশ করা হয়েছে।"
          : "কনটেন্ট খসড়ায় নেওয়া হয়েছে।",
      );
    } catch (error) {
      toast(getErrorMessage(error), "error");
    }
  }

  async function toggleSection(item: ContentItem) {
    const newEnabled = !item.enabled;

    try {
      const res = await fetch(`${API_URL}/website-content/${item.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          enabled: newEnabled,
        }),
      });

      const data = await getResponseData(res);

      if (!res.ok) {
        throw new Error(data.message || "Section পরিবর্তন করা যায়নি।");
      }

      setContent((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, enabled: newEnabled } : row,
        ),
      );

      toast(
        newEnabled
          ? `${typeLabels[item.type]} চালু করা হয়েছে।`
          : `${typeLabels[item.type]} বন্ধ করা হয়েছে।`,
      );
    } catch (error) {
      toast(getErrorMessage(error), "error");
    }
  }

  async function confirmDelete() {
    if (!deleteId) return;

    const item = content.find((row) => row.id === deleteId);

    try {
      setDeleting(true);

      const res = await fetch(`${API_URL}/website-content/${deleteId}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await getResponseData(res);

      if (!res.ok) {
        throw new Error(data.message || "কনটেন্ট মুছে ফেলা যায়নি।");
      }

      setContent((prev) => prev.filter((row) => row.id !== deleteId));

      let imageDeleteFailed = false;

      if (item?.imagePublicId) {
        try {
          await destroyImage(item.imagePublicId);
        } catch {
          imageDeleteFailed = true;
        }
      }

      setDeleteId(null);
      setModal(null);

      if (imageDeleteFailed) {
        toast(
          "কনটেন্ট মুছে ফেলা হয়েছে, তবে Cloudinary ছবিটি মুছে ফেলা যায়নি।",
          "error",
        );
      } else {
        toast("কনটেন্ট মুছে ফেলা হয়েছে।");
      }
    } catch (error) {
      toast(getErrorMessage(error), "error");
    } finally {
      setDeleting(false);
    }
  }

  function openPreview(item: ContentItem) {
    setSelectedItem(item);
    setModal("preview");
  }

  return (
    <div className="min-h-screen space-y-6 bg-[#F8F9FB] p-4 text-gray-900 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
            <Globe size={16} />
            ওয়েবসাইট ব্যবস্থাপনা
            <ChevronRight size={14} />
            <span className="text-gray-800">হোমপেজ কনটেন্ট</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight">হোমপেজ কনটেন্ট</h1>

          <p className="mt-1 text-sm text-gray-500">
            ওয়েবসাইটের হোমপেজের প্রতিটি Section এখান থেকে পরিচালনা করুন।
          </p>
        </div>

        <button
          onClick={openCreate}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#D64E3D] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#bd4032]"
        >
          <Plus size={18} />
          নতুন কনটেন্ট যোগ করুন
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "মোট কনটেন্ট",
            value: content.length,
            icon: Layers3,
            color: "bg-orange-50 text-[#D64E3D]",
          },
          {
            label: "প্রকাশিত",
            value: publishedCount,
            icon: CheckCircle2,
            color: "bg-green-50 text-green-600",
          },
          {
            label: "খসড়া",
            value: draftCount,
            icon: LayoutTemplate,
            color: "bg-blue-50 text-blue-600",
          },
          {
            label: "চালু আছে",
            value: enabledCount,
            icon: ToggleRight,
            color: "bg-purple-50 text-purple-600",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{item.label}</p>
                <p className="mt-2 text-2xl font-bold">{item.value}</p>
              </div>

              <div className={`rounded-xl p-3 ${item.color}`}>
                <item.icon size={22} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#F2D6D0] bg-[#FFF5F2] p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <div className="rounded-xl bg-white p-3 text-[#D64E3D] shadow-sm">
            <MonitorSmartphone size={23} />
          </div>

          <div>
            <h3 className="font-bold">হোমপেজ নিয়ন্ত্রণ</h3>
            <p className="mt-1 text-sm text-gray-600">
              যেসব Section ওয়েবসাইটে দেখাতে চান না, সেগুলো Switch দিয়ে বন্ধ
              রাখুন।
            </p>
          </div>
        </div>

        <button
          onClick={() => window.open("/", "_blank")}
          className="flex items-center justify-center gap-2 rounded-xl border border-[#D64E3D]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#D64E3D] hover:bg-[#D64E3D] hover:text-white"
        >
          <ExternalLink size={15} />
          ওয়েবসাইট দেখুন
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="border-b border-gray-100 px-4 pt-4">
          <div className="flex gap-2 overflow-x-auto pb-3">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  activeTab === tab.id
                    ? "bg-[#D64E3D] text-white"
                    : "bg-gray-50 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                }`}
              >
                <tab.icon size={16} />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold">
              {activeTab === "all"
                ? "সব হোমপেজ কনটেন্ট"
                : typeLabels[activeTab]}
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              {content.length}টি কনটেন্টের মধ্যে {filteredContent.length}টি
              দেখানো হচ্ছে
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="কনটেন্ট খুঁজুন..."
                className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#D64E3D] sm:w-56"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | ContentStatus)
              }
              className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#D64E3D]"
            >
              <option value="all">সব স্ট্যাটাস</option>
              <option value="published">প্রকাশিত</option>
              <option value="draft">খসড়া</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-2">
          {loading ? (
            <div className="col-span-full flex flex-col items-center justify-center py-16 text-gray-400">
              <Loader2 size={30} className="animate-spin text-[#D64E3D]" />
              <p className="mt-3 text-sm">কনটেন্ট লোড হচ্ছে...</p>
            </div>
          ) : (
            <>
              {filteredContent.map((item) => (
                <div
                  key={item.id}
                  className="group overflow-hidden rounded-2xl border border-gray-100 transition hover:border-[#D64E3D]/30 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3 p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFF1ED] text-[#D64E3D]">
                        <TypeIcon type={item.type} />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-bold">{item.title}</p>
                        <p className="mt-1 text-xs text-gray-400">
                          {typeLabels[item.type]}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                        item.status === "published"
                          ? "bg-green-50 text-green-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {item.status === "published" ? "প্রকাশিত" : "খসড়া"}
                    </span>
                  </div>

                  {item.imageUrl ? (
                    <div className="mx-4 h-36 overflow-hidden rounded-xl bg-gray-50">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="mx-4 flex h-28 items-center justify-center rounded-xl bg-gradient-to-br from-[#FFF5F2] to-gray-50">
                      <div className="text-center text-[#D64E3D]">
                        <TypeIcon type={item.type} />
                        <p className="mt-2 text-xs text-gray-400">
                          ছবির URL যুক্ত করা হয়নি
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="p-4">
                    {item.subtitle && (
                      <p className="text-sm font-semibold text-gray-700">
                        {item.subtitle}
                      </p>
                    )}

                    <p className="mt-2 line-clamp-2 whitespace-pre-line text-sm leading-6 text-gray-500">
                      {item.content}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                      <div className="flex items-center gap-2 text-xs text-gray-400">
                        <GripVertical size={15} />
                        ক্রম: {item.sortOrder}
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          onClick={() => openPreview(item)}
                          title="বিস্তারিত দেখুন"
                          className="rounded-lg p-2 text-gray-400 transition hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          onClick={() => toggleSection(item)}
                          title={
                            item.enabled
                              ? "Section বন্ধ করুন"
                              : "Section চালু করুন"
                          }
                          className={`flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold ${
                            item.enabled
                              ? "text-green-600 hover:bg-green-50"
                              : "text-gray-400 hover:bg-gray-100"
                          }`}
                        >
                          {item.enabled ? (
                            <ToggleRight size={20} />
                          ) : (
                            <ToggleLeft size={20} />
                          )}
                          {item.enabled ? "চালু" : "বন্ধ"}
                        </button>

                        <button
                          onClick={() => toggleStatus(item)}
                          title="প্রকাশের অবস্থা পরিবর্তন"
                          className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                            item.status === "published"
                              ? "text-amber-600 hover:bg-amber-50"
                              : "text-green-600 hover:bg-green-50"
                          }`}
                        >
                          {item.status === "published"
                            ? "খসড়া করুন"
                            : "প্রকাশ করুন"}
                        </button>

                        <button
                          onClick={() => openEdit(item)}
                          title="সম্পাদনা করুন"
                          className="rounded-lg p-2 text-gray-400 transition hover:bg-[#FFF1ED] hover:text-[#D64E3D]"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => {
                            setDeleteId(item.id);
                            setModal("delete");
                          }}
                          title="মুছে ফেলুন"
                          className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {filteredContent.length === 0 && (
                <div className="col-span-full flex flex-col items-center justify-center py-16 text-center">
                  <div className="rounded-2xl bg-gray-50 p-4 text-gray-400">
                    <Layers3 size={30} />
                  </div>

                  <h3 className="mt-4 font-bold">কোনো কনটেন্ট পাওয়া যায়নি</h3>

                  <p className="mt-1 text-sm text-gray-400">
                    অন্য কিছু লিখে খুঁজুন অথবা নতুন কনটেন্ট তৈরি করুন।
                  </p>

                  <button
                    onClick={openCreate}
                    className="mt-4 flex items-center gap-2 rounded-xl bg-[#D64E3D] px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    <Plus size={16} />
                    কনটেন্ট যোগ করুন
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {modal === "form" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-[2px]">
          <div className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold">
                  {editingItem ? "কনটেন্ট সম্পাদনা" : "নতুন কনটেন্ট তৈরি করুন"}
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  হোমপেজের কনটেন্টের তথ্য যোগ করুন অথবা পরিবর্তন করুন।
                </p>
              </div>

              <button
                onClick={closeForm}
                disabled={saving || uploading}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={form.handleSubmit(saveContent)}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="space-y-5 overflow-y-auto p-6">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      কনটেন্টের ধরন
                    </label>

                    <select
                      {...form.register("type")}
                      disabled={!!editingItem}
                      className={inputClass}
                    >
                      {Object.entries(typeLabels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      প্রকাশের অবস্থা
                    </label>

                    <select {...form.register("status")} className={inputClass}>
                      <option value="draft">খসড়া</option>
                      <option value="published">প্রকাশিত</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    শিরোনাম <span className="text-red-500">*</span>
                  </label>

                  <input
                    {...form.register("title")}
                    placeholder="কনটেন্টের শিরোনাম লিখুন"
                    className={inputClass}
                  />

                  {form.formState.errors.title && (
                    <p className="mt-1 text-xs text-red-500">
                      {form.formState.errors.title.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    সাবটাইটেল
                  </label>

                  <input
                    {...form.register("subtitle")}
                    placeholder="সংক্ষিপ্ত সাবটাইটেল লিখুন"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    বিবরণ
                  </label>

                  <textarea
                    {...form.register("content")}
                    rows={4}
                    placeholder="কনটেন্টের বিস্তারিত লিখুন..."
                    className={`${inputClass} resize-y`}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    ছবি আপলোড
                  </label>

                  <div className="rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 p-4">
                    {form.watch("imageUrl") ? (
                      <div className="space-y-3">
                        <div className="overflow-hidden rounded-xl">
                          <img
                            src={form.watch("imageUrl")}
                            alt="ছবির প্রিভিউ"
                            className="h-48 w-full object-cover"
                          />
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-100">
                            {uploading ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <Upload size={16} />
                            )}
                            ছবি পরিবর্তন
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              disabled={uploading || saving}
                              onChange={(e) => {
                                const file = e.target.files?.[0];

                                if (file) {
                                  uploadImage(file);
                                }

                                e.target.value = "";
                              }}
                            />
                          </label>

                          <button
                            type="button"
                            onClick={removeImage}
                            disabled={uploading || saving}
                            className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
                          >
                            <Trash2 size={16} />
                            ছবি সরান
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label className="flex cursor-pointer flex-col items-center justify-center py-6 text-center">
                        {uploading ? (
                          <Loader2
                            size={30}
                            className="animate-spin text-[#D64E3D]"
                          />
                        ) : (
                          <div className="rounded-xl bg-white p-4 text-[#D64E3D] shadow-sm">
                            <Upload size={25} />
                          </div>
                        )}

                        <p className="mt-3 text-sm font-semibold text-gray-700">
                          {uploading
                            ? "ছবি আপলোড হচ্ছে..."
                            : "ছবি নির্বাচন করুন"}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          JPG, PNG অথবা WEBP
                        </p>

                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={uploading || saving}
                          onChange={(e) => {
                            const file = e.target.files?.[0];

                            if (file) {
                              uploadImage(file);
                            }

                            e.target.value = "";
                          }}
                        />
                      </label>
                    )}
                  </div>

                  <input type="hidden" {...form.register("imageUrl")} />
                  <input type="hidden" {...form.register("imagePublicId")} />
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      বাটনের লেখা
                    </label>

                    <input
                      {...form.register("buttonText")}
                      placeholder="যেমন: Shop Now"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      বাটনের লিংক
                    </label>

                    <input
                      {...form.register("buttonUrl")}
                      placeholder="যেমন: /products"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    প্রদর্শনের ক্রম
                  </label>

                  <input
                    type="number"
                    min="0"
                    {...form.register("sortOrder")}
                    className={inputClass}
                  />

                  <p className="mt-1 text-xs text-gray-400">
                    কম নম্বরের কনটেন্ট আগে দেখানো হবে।
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-gray-100 bg-gray-50 px-6 py-4">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving || uploading}
                  className="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                  বাতিল
                </button>

                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="flex items-center gap-2 rounded-xl bg-[#D64E3D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#bd4032] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}

                  {saving
                    ? "সংরক্ষণ হচ্ছে..."
                    : editingItem
                      ? "পরিবর্তন সংরক্ষণ"
                      : "কনটেন্ট তৈরি করুন"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal === "preview" && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
              <div>
                <h2 className="font-bold">কনটেন্টের বিস্তারিত</h2>
                <p className="mt-1 text-xs text-gray-400">
                  {typeLabels[selectedItem.type]}
                </p>
              </div>

              <button
                onClick={() => setModal(null)}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 p-6">
              {selectedItem.imageUrl && (
                <img
                  src={selectedItem.imageUrl}
                  alt={selectedItem.title}
                  className="h-48 w-full rounded-xl object-cover"
                />
              )}

              <div className="flex items-start justify-between gap-3">
                <h3 className="text-xl font-bold">{selectedItem.title}</h3>

                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                    selectedItem.enabled
                      ? "bg-green-50 text-green-700"
                      : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {selectedItem.enabled ? "Section চালু" : "Section বন্ধ"}
                </span>
              </div>

              {selectedItem.subtitle && (
                <p className="text-sm font-medium text-gray-600">
                  {selectedItem.subtitle}
                </p>
              )}

              <p className="whitespace-pre-line text-sm leading-7 text-gray-500">
                {selectedItem.content}
              </p>

              {selectedItem.buttonText && (
                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs text-gray-400">বাটন</p>
                  <p className="mt-1 text-sm font-semibold">
                    {selectedItem.buttonText}
                  </p>
                  <p className="mt-1 break-all text-xs text-[#D64E3D]">
                    {selectedItem.buttonUrl}
                  </p>
                </div>
              )}

              <div className="flex justify-between border-t border-gray-100 pt-4 text-xs text-gray-400">
                <span>প্রদর্শনের ক্রম: {selectedItem.sortOrder}</span>
                <span>
                  আপডেট:{" "}
                  {selectedItem.updatedAt
                    ? new Date(selectedItem.updatedAt).toLocaleDateString(
                        "bn-BD",
                      )
                    : "-"}
                </span>
              </div>

              <button
                onClick={() => openEdit(selectedItem)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D64E3D] py-3 text-sm font-semibold text-white hover:bg-[#bd4032]"
              >
                <Pencil size={16} />
                কনটেন্ট সম্পাদনা করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {modal === "delete" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertTriangle size={23} />
            </div>

            <h2 className="text-center text-lg font-bold">
              কনটেন্ট মুছে ফেলবেন?
            </h2>

            <p className="mt-2 text-center text-sm leading-6 text-gray-500">
              আপনি কি নিশ্চিত যে এই কনটেন্টটি মুছে ফেলতে চান?
            </p>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => {
                  setModal(null);
                  setDeleteId(null);
                }}
                disabled={deleting}
                className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 disabled:opacity-50"
              >
                বাতিল
              </button>

              <button
                onClick={confirmDelete}
                disabled={deleting}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting && <Loader2 size={15} className="animate-spin" />}
                {deleting ? "মুছে ফেলা হচ্ছে..." : "মুছে ফেলুন"}
              </button>
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div className="fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-3 rounded-xl bg-gray-900 px-4 py-3 text-sm font-medium text-white shadow-xl">
          {noticeType === "success" ? (
            <CheckCircle2 size={18} className="shrink-0 text-green-400" />
          ) : (
            <AlertTriangle size={18} className="shrink-0 text-red-400" />
          )}
          {notice}
        </div>
      )}
    </div>
  );
}
