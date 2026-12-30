"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ImagePlus,
  Plus,
  Trash2,
  Loader2,
  Save,
} from "lucide-react";

const attributeSchema = z.object({
  name: z.string().min(1, "Attribute name is required"),
  slug: z.string().min(1, "Attribute slug is required"),
  inputType: z.enum(["text", "number", "select", "textarea", "boolean"]),
  required: z.boolean(),
  options: z.string().optional(),
});

const categorySchema = z.object({
  name: z.string().min(2, "Category name must be at least 2 characters"),
  slug: z
    .string()
    .min(2, "Slug is required")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Use lowercase letters, numbers and hyphens only",
    ),
  parentId: z.string().optional(),
  image: z.string().optional(),
  description: z.string().optional(),
  sortOrder: z.coerce.number().int().min(0),
  status: z.boolean(),
  attributes: z.array(attributeSchema),
});

type Values = z.infer<typeof categorySchema>;
type Option = { id: string; name: string };

const defaults: Values = {
  name: "",
  slug: "",
  parentId: "",
  image: "",
  description: "",
  sortOrder: 0,
  status: true,
  attributes: [],
};

const slugify = (text: string) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

async function api(url: string, init?: RequestInit) {
  const res = await fetch(url, { ...init, credentials: "include" });
  const result = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(result.message || "Something went wrong");
  return result.data ?? result;
}

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api"
).replace(/\/api\/?$/, "");

const toForm = (c: any): Values => ({
  name: c.name,
  slug: c.slug,
  parentId: c.parentId ?? "",
  image: c.image ?? "",
  description: c.description ?? "",
  sortOrder: c.sortOrder,
  status: c.status,
  attributes: (c.attributeConfig?.attributes ?? []).map((a: any) => ({
    ...a,
    required: Boolean(a.required),
    options: a.options?.join(", ") ?? "",
  })),
});

const toPayload = ({ attributes, ...v }: Values) => ({
  ...v,
  parentId: v.parentId || null,
  image: v.image || null,
  description: v.description || null,
  attributeConfig: {
    attributes: attributes.map((a) => ({
      ...a,
      options:
        a.options
          ?.split(",")
          .map((o) => o.trim())
          .filter(Boolean) ?? [],
    })),
  },
});

const input =
  "w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-[#D64E3D] focus:ring-4 focus:ring-[#D64E3D]/10";
const primary =
  "flex items-center justify-center gap-2 rounded-xl bg-[#D64E3D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#bd4032] disabled:opacity-60";

function Field({
  label,
  error,
  hint,
  className = "",
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium text-gray-700">
        {label}
      </span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs text-red-500">{error}</span>
      ) : (
        hint && <span className="mt-1 block text-xs text-gray-400">{hint}</span>
      )}
    </label>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
      <h2 className="mb-5 text-base font-semibold text-gray-900">{title}</h2>
      {children}
    </section>
  );
}

export default function CategoryForm({ categoryId }: { categoryId?: string }) {
  const router = useRouter();
  const isEdit = Boolean(categoryId);
  const [categories, setCategories] = useState<Option[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<Values>({
    resolver: zodResolver(categorySchema) as never,
    defaultValues: defaults,
  });
  const { fields, append, remove } = useFieldArray({
    control,
    name: "attributes",
  });

  const name = watch("name");
  const image = watch("image");
  const busy = isSubmitting || uploading;

  // auto slug (slug nije edit korle ar overwrite hobe na)
  useEffect(() => {
    if (!isEdit && !dirtyFields.slug) setValue("slug", slugify(name));
  }, [name, isEdit, dirtyFields.slug, setValue]);

  useEffect(() => {
    api(`${API_URL}/api/categories`)
      .then(setCategories)
      .catch((e) => setError(e.message));
    if (categoryId) {
      api(`${API_URL}/api/categories/${categoryId}`)
        .then((c) => reset(toForm(c)))
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }
  }, [categoryId, reset]);

  async function upload(file?: File) {
    if (!file || uploading) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
      return setError("Please choose a JPG, PNG or WEBP image.");
    if (file.size > 2 * 1024 * 1024)
      return setError("Image must be under 2MB.");

    setError("");
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const { url } = await api(`${API_URL}/api/upload`, {
        method: "POST",
        body,
      });
      setValue("image", url, { shouldDirty: true });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(values: Values) {
    setError("");
    try {
      await api(
        isEdit
          ? `${API_URL}/api/categories/${categoryId}`
          : `${API_URL}/api/categories`,
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(toPayload(values)),
        },
      );
      router.push("/dashboard/categories");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const SaveButton = (
    <button type="submit" disabled={busy} className={primary}>
      {isSubmitting ? (
        <Loader2 className="animate-spin" size={17} />
      ) : (
        <Save size={17} />
      )}
      {isEdit ? "Update category" : "Create category"}
    </button>
  );

  if (loading)
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="animate-spin text-[#D64E3D]" size={28} />
      </div>
    );

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mx-auto max-w-6xl space-y-6"
    >
      <header className="flex flex-wrap items-end justify-between gap-4 rounded-2xl bg-[#FFF5F2] p-5 sm:p-6">
        <div>
          <button
            type="button"
            onClick={() => router.back()}
            className="mb-3 flex items-center gap-2 text-sm text-gray-500 hover:text-[#D64E3D]"
          >
            <ArrowLeft size={16} /> Back to categories
          </button>
          <h1 className="text-2xl font-semibold text-gray-900">
            {isEdit ? "Edit category" : "Create category"}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage category information and product attributes.
          </p>
        </div>
        {SaveButton}
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600"
        >
          {error}
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Basic information">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category name *" error={errors.name?.message}>
                <input
                  {...register("name")}
                  placeholder="e.g. Men's Clothing"
                  className={input}
                />
              </Field>
              <Field label="Slug *" error={errors.slug?.message}>
                <input
                  {...register("slug")}
                  placeholder="mens-clothing"
                  className={input}
                />
              </Field>
              <Field label="Parent category">
                {/* key: options load hole selected value thik thake */}
                <select
                  key={categories.length}
                  {...register("parentId")}
                  className={input}
                >
                  <option value="">None (main category)</option>
                  {categories
                    .filter((c) => c.id !== categoryId)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="Sort order" error={errors.sortOrder?.message}>
                <input
                  type="number"
                  min="0"
                  {...register("sortOrder")}
                  className={input}
                />
              </Field>
              <Field label="Description" className="sm:col-span-2">
                <textarea
                  {...register("description")}
                  rows={4}
                  placeholder="Write category description..."
                  className={input}
                />
              </Field>
            </div>
          </Card>

          <Card title="Product attributes">
            {fields.length === 0 && (
              <p className="mb-4 text-sm text-gray-500">
                No attributes yet. Add fields like Material, Brand, Weight or
                Ingredients.
              </p>
            )}
            <div className="space-y-4">
              {fields.map((field, i) => (
                <div
                  key={field.id}
                  className="rounded-xl border border-gray-200 bg-gray-50 p-4"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm font-medium text-gray-700">
                      Attribute {i + 1}
                    </p>
                    <button
                      type="button"
                      onClick={() => remove(i)}
                      aria-label={`Remove attribute ${i + 1}`}
                      className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Name"
                      error={errors.attributes?.[i]?.name?.message}
                    >
                      <input
                        {...register(`attributes.${i}.name`)}
                        placeholder="e.g. Material"
                        className={input}
                      />
                    </Field>
                    <Field
                      label="Slug"
                      error={errors.attributes?.[i]?.slug?.message}
                    >
                      <input
                        {...register(`attributes.${i}.slug`)}
                        placeholder="e.g. material"
                        className={input}
                      />
                    </Field>
                    <Field label="Input type">
                      <select
                        {...register(`attributes.${i}.inputType`)}
                        className={input}
                      >
                        <option value="text">Text</option>
                        <option value="number">Number</option>
                        <option value="select">Select</option>
                        <option value="textarea">Textarea</option>
                        <option value="boolean">Yes / No</option>
                      </select>
                    </Field>
                    <Field
                      label="Options"
                      hint="Comma separated. Mainly for Select."
                    >
                      <input
                        {...register(`attributes.${i}.options`)}
                        placeholder="Small, Medium, Large"
                        className={input}
                      />
                    </Field>
                    <label className="flex items-center gap-2 text-sm text-gray-600">
                      <input
                        type="checkbox"
                        {...register(`attributes.${i}.required`)}
                        className="h-4 w-4 accent-[#D64E3D]"
                      />
                      Required field
                    </label>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                append({
                  name: "",
                  slug: "",
                  inputType: "text",
                  required: false,
                  options: "",
                })
              }
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#D64E3D] py-3 text-sm font-medium text-[#D64E3D] hover:bg-[#FFF5F2]"
            >
              <Plus size={16} /> Add attribute
            </button>
          </Card>
        </div>

        <aside className="space-y-6">
          <Card title="Category image">
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                upload(e.dataTransfer.files[0]);
              }}
              className="relative flex aspect-square cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-gray-300 bg-[#FFF5F2] text-center focus-within:ring-4 focus-within:ring-[#D64E3D]/20 hover:border-[#D64E3D]"
            >
              {uploading ? (
                <Loader2 className="animate-spin text-[#D64E3D]" size={28} />
              ) : image ? (
                <img
                  src={image}
                  alt="Category preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <>
                  <ImagePlus className="mb-2 text-[#D64E3D]" size={30} />
                  <span className="text-sm font-medium text-gray-700">
                    Click or drop an image
                  </span>
                  <span className="mt-1 text-xs text-gray-400">
                    JPG, PNG or WEBP, max 2MB
                  </span>
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploading}
                className="sr-only"
                onChange={(e) => {
                  upload(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            {image && (
              <button
                type="button"
                onClick={() => setValue("image", "", { shouldDirty: true })}
                className="mt-3 flex items-center gap-2 text-sm text-red-500 hover:underline"
              >
                <Trash2 size={15} /> Remove image
              </button>
            )}
          </Card>

          <Card title="Publishing">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <span className="text-sm text-gray-600">
                Enable this category
              </span>
              <input
                type="checkbox"
                {...register("status")}
                className="h-5 w-5 accent-[#D64E3D]"
              />
            </label>
          </Card>

          <Card title="Category tips">
            <ul className="list-disc space-y-2 pl-4 text-xs leading-5 text-gray-600">
              <li>Use a clear category name.</li>
              <li>Keep the slug unique.</li>
              <li>Choose a parent category for subcategories.</li>
              <li>Add only relevant product attributes.</li>
              <li>Use sort order to control display position.</li>
            </ul>
          </Card>
        </aside>
      </div>

      <div className="flex justify-end gap-3 border-t border-gray-200 pt-5">
        <button
          type="button"
          onClick={() => router.push("/dashboard/categories")}
          className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
        >
          Cancel
        </button>
        {SaveButton}
      </div>
    </form>
  );
}
