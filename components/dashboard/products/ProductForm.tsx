"use client";

import { useEffect, useRef, useState } from "react";
import {
  useFieldArray,
  useForm,
  useWatch,
  type FieldErrors,
} from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
  Save,
  Package,
  Boxes,
  Images,
  ImagePlus,
  UploadCloud,
  Star,
  Loader2,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api";

const MAX_IMAGES = 5;
const MAX_SIZE_MB = 5;
const MAX_VARIANTS = 100;

// ========================================
// TYPES
// ========================================

type CategoryAttribute = {
  name: string;
  slug: string;
  inputType: string;
  options?: string[];
  required?: boolean;
};

type Category = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  status: boolean;
  attributeConfig?: {
    attributes?: CategoryAttribute[];
    variantAttributes?: CategoryAttribute[];
    units?: string[];
  } | null;
};

type Unit = {
  id: string;
  name: string;
  symbol: string;
  dimension: string;
  conversionFactor: number;
  status: boolean;
};

type ImageItem = {
  id: string;
  url: string;
  publicId: string;
  preview: string;
  uploading?: boolean;
};

function getCloudinaryPublicId(url: string): string {
  const uploadMarker = "/upload/";
  const uploadIndex = url.indexOf(uploadMarker);

  if (uploadIndex === -1) return "";

  const path = url.slice(uploadIndex + uploadMarker.length);
  const withoutVersion = path.replace(/^v\d+\//, "");
  return withoutVersion.replace(/\.[^/.]+$/, "");
}

type Tab = "general" | "variants" | "media";

// ========================================
// SCHEMA
// ========================================

const schema = z.object({
  name: z.string().min(2, "Product name কমপক্ষে ২ অক্ষরের হতে হবে"),

  slug: z
    .string()
    .min(2, "Slug দিতে হবে")
    .regex(/^[a-z0-9-]+$/, "Invalid slug"),

  categoryId: z.string().min(1, "Category নির্বাচন করুন"),

  productType: z.enum(["simple", "variable"]),

  description: z.string().optional(),
  shortDescription: z.string().optional(),

  variantAttributeSlugs: z.array(z.string()),

  variants: z
    .array(
      z.object({
        name: z.string().min(1, "Variant name দিতে হবে"),
        sku: z.string().min(2, "SKU দিতে হবে"),
        unit: z.string().min(1, "Unit নির্বাচন করুন"),
        stockQuantity: z.coerce.number().min(0),
        lowStockAlert: z.coerce.number().min(0),
        costPrice: z.coerce.number().min(0),
        regularPrice: z.coerce.number().min(0),
        salePrice: z
          .union([z.literal(""), z.coerce.number().min(0)])
          .optional(),
        attributes: z.record(z.string(), z.string()),
      }),
    )
    .min(1, "কমপক্ষে একটি variant দিন"),

  isFeatured: z.boolean(),

  status: z.enum(["active", "inactive", "draft"]),

  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  metaKeywords: z.string().optional(),
});

type FormInput = z.input<typeof schema>;
type FormValues = z.output<typeof schema>;

// ========================================
// TABS
// ========================================

const tabs: {
  id: Tab;
  label: string;
  icon: typeof Package;
}[] = [
  { id: "general", label: "General", icon: Package },
  { id: "variants", label: "Variants & Stock", icon: Boxes },
  { id: "media", label: "Media", icon: Images },
];

// ========================================
// STYLES
// ========================================

const input =
  "w-full rounded-xl border border-gray-200 bg-gray-50/60 px-3.5 py-2.5 text-sm text-gray-800 outline-none transition hover:border-gray-300 focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10";

const card = "rounded-2xl border border-gray-100 bg-white p-5 shadow-sm";

const primaryBtn =
  "flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60";

const ghostBtn =
  "flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40";

// ========================================
// EMPTY VARIANT
// ========================================

const emptyVariant = (
  unit: string,
  name = "Default",
  attributes: Record<string, string> = {},
) => ({
  name,
  sku: "",
  unit,
  stockQuantity: 0,
  lowStockAlert: 5,
  costPrice: 0,
  regularPrice: 0,
  salePrice: "" as const,
  attributes,
});

// ========================================
// FIELD
// ========================================

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-gray-700">
        {label}
      </span>

      {children}

      {error && (
        <span className="mt-1 block text-xs text-red-500">{error}</span>
      )}
    </label>
  );
}

// ========================================
// GENERATE COMBINATIONS
// ========================================

function generateCombinations(
  attributes: CategoryAttribute[],
): Record<string, string>[] {
  let combinations: Record<string, string>[] = [{}];

  for (const attribute of attributes) {
    const options = attribute.options ?? [];

    combinations = combinations.flatMap((combination) =>
      options.map((option) => ({
        ...combination,
        [attribute.slug]: option,
      })),
    );

    if (combinations.length > MAX_VARIANTS) {
      throw new Error(`সর্বোচ্চ ${MAX_VARIANTS} টি Variant তৈরি করা যাবে।`);
    }
  }

  return combinations;
}

// ========================================
// IMAGE UPLOAD API
// ========================================

async function uploadImage(file: File) {
  const formData = new FormData();

  // তোমার upload API-তে field name যদি অন্য কিছু হয়,
  // তাহলে এখানে "image" পরিবর্তন করবে।
  formData.append("file", file);

  const res = await fetch(`${API_URL}/upload`, {
    method: "POST",
    body: formData,
  });

  const result = await res.json();

  if (!res.ok || !result.success) {
    throw new Error(result.message || "Image upload failed");
  }

  const data = result.data ?? result;

  const url = data.url ?? data.secure_url;
  const publicId = data.public_id ?? data.publicId;

  if (!url || !publicId) {
    throw new Error("Upload API থেকে image URL অথবা public_id পাওয়া যায়নি");
  }

  return {
    url: String(url),
    publicId: String(publicId),
  };
}

// ========================================
// IMAGE DESTROY API
// ========================================

async function destroyImage(publicId: string) {
  const res = await fetch(`${API_URL}/destroy`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      public_id: publicId,
    }),
  });

  const result = await res.json();

  if (!res.ok || result.success === false) {
    throw new Error(result.message || "Image delete failed");
  }

  return result;
}

// ========================================
// MAIN COMPONENT
// ========================================

export default function ProductForm({
  mode = "create",
  productId,
}: {
  mode?: "create" | "edit";
  productId?: string;
}) {
  const [tab, setTab] = useState<Tab>("general");

  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categoryError, setCategoryError] = useState("");

  const [units, setUnits] = useState<Unit[]>([]);
  const [loadingUnits, setLoadingUnits] = useState(true);
  const [unitError, setUnitError] = useState("");

  const [selectedVariantAttributes, setSelectedVariantAttributes] = useState<
    string[]
  >([]);

  const [generatedVariantAttributes, setGeneratedVariantAttributes] = useState<
    string[]
  >([]);

  const [variantError, setVariantError] = useState("");

  const [images, setImages] = useState<ImageItem[]>([]);
  const [imageError, setImageError] = useState("");
  const [dragging, setDragging] = useState(false);

  const [pageError, setPageError] = useState("");
  const [pageSuccess, setPageSuccess] = useState("");

  const [loadingProduct, setLoadingProduct] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const imagesRef = useRef<ImageItem[]>([]);

  // ========================================
  // FORM
  // ========================================

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, any, FormValues>({
    resolver: zodResolver(schema),

    defaultValues: {
      name: "",
      slug: "",
      categoryId: "",
      productType: "simple",
      description: "",
      shortDescription: "",
      variantAttributeSlugs: [],
      variants: [emptyVariant("")],
      isFeatured: false,
      status: "draft",
      metaTitle: "",
      metaDescription: "",
      metaKeywords: "",
    },
  });

  const categoryId = useWatch({
    control,
    name: "categoryId",
  });

  const variants = useFieldArray({
    control,
    name: "variants",
  });

  const category = categories.find((item) => item.id === categoryId);

  const categoryAttributes = category?.attributeConfig?.attributes ?? [];

  const defaultUnit = units[0]?.name ?? "";

  const availableVariantAttributes = categoryAttributes.filter(
    (attribute) => attribute.options && attribute.options.length > 0,
  );

  const tabIndex = tabs.findIndex((item) => item.id === tab);

  // ========================================
  // FETCH CATEGORIES
  // ========================================

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoadingCategories(true);
        setCategoryError("");

        const res = await fetch(`${API_URL}/categories`);
        const result = await res.json();

        if (!res.ok || !result.success) {
          throw new Error(result.message || "Category load করা যায়নি");
        }

        setCategories(
          (result.data ?? []).filter((item: Category) => item.status === true),
        );
      } catch (error) {
        setCategoryError(
          error instanceof Error ? error.message : "Category load করা যায়নি",
        );
      } finally {
        setLoadingCategories(false);
      }
    };

    fetchCategories();
  }, []);

  // ========================================
  // FETCH UNITS
  // ========================================

  useEffect(() => {
    const fetchUnits = async () => {
      try {
        setLoadingUnits(true);
        setUnitError("");

        const res = await fetch(`${API_URL}/units`);
        const result = await res.json();
        if (!res.ok || !result.success) {
          throw new Error(result.message || "Unit load করা যায়নি");
        }

        const activeUnits: Unit[] = (result.data ?? []).filter(
          (unit: Unit) => unit.status === true,
        );

        setUnits(activeUnits);

        if (activeUnits.length > 0) {
          setValue("variants.0.unit", activeUnits[0].name);
        }
      } catch (error) {
        setUnitError(
          error instanceof Error ? error.message : "Unit load করা যায়নি",
        );
      } finally {
        setLoadingUnits(false);
      }
    };

    fetchUnits();
  }, [setValue]);

  // ========================================
  // IMAGE CLEANUP
  // ========================================

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(() => {
    return () => {
      imagesRef.current.forEach((item) => {
        if (item.preview.startsWith("blob:")) {
          URL.revokeObjectURL(item.preview);
        }
      });
    };
  }, []);

  // ========================================
  // EDIT: FETCH PRODUCT
  // ========================================

  useEffect(() => {
    if (
      mode !== "edit" ||
      !productId ||
      categories.length === 0 ||
      loadingUnits
    ) {
      return;
    }

    const fetchProduct = async () => {
      try {
        setLoadingProduct(true);
        setPageError("");

        const res = await fetch(`${API_URL}/products/${productId}`);
        const result = await res.json();

        if (!res.ok || !result.success) {
          throw new Error(result.message || "Product load করা যায়নি");
        }

        const product = result.data;

        const productCategoryId = String(product.categoryId);

        const productCategory = categories.find(
          (item) => item.id === productCategoryId,
        );

        const productVariants = (
          product.variants ??
          product.productVariantByProductId ??
          []
        ).map((variant: any) => {
          const sellingUnits =
            variant.sellingUnits ?? variant.variantSellingUnitByVariantId ?? [];
          const sellingUnit =
            sellingUnits.find((item: any) => item.isDefault) ?? sellingUnits[0];

          return {
            name: variant.name ?? "Default",
            sku: variant.sku ?? "",
            unit:
              sellingUnit?.unit?.name ?? variant.baseUnit?.name ?? defaultUnit,
            stockQuantity: Number(variant.stockQuantity ?? 0),
            lowStockAlert: Number(variant.lowStockAlert ?? 5),
            costPrice: Number(variant.costPrice ?? 0),
            regularPrice: Number(sellingUnit?.regularPrice ?? 0),
            salePrice:
              sellingUnit?.salePrice == null
                ? ""
                : Number(sellingUnit.salePrice),
            attributes: variant.attributes ?? {},
          };
        });

        reset({
          name: product.name ?? "",
          slug: product.slug ?? "",
          categoryId: productCategoryId,
          productType: product.productType ?? "simple",
          description: product.description ?? "",
          shortDescription: product.shortDescription ?? "",
          variantAttributeSlugs: [],
          variants:
            productVariants.length > 0
              ? productVariants
              : [emptyVariant(defaultUnit)],
          isFeatured: Boolean(product.isFeatured),
          status: product.status ? "active" : "inactive",
          metaTitle: product.metaTitle ?? "",
          metaDescription: product.metaDescription ?? "",
          metaKeywords: product.metaKeywords ?? "",
        });

        const productImages = (
          product.images ??
          product.productImageByProductId ??
          []
        ).map((image: any, index: number) => ({
          id: String(image.id ?? index),
          url: image.imageUrl,
          publicId:
            image.publicId ?? getCloudinaryPublicId(image.imageUrl ?? ""),
          preview: image.imageUrl,
        }));

        setImages(productImages);
      } catch (error) {
        setPageError(
          error instanceof Error ? error.message : "Product load করা যায়নি",
        );
      } finally {
        setLoadingProduct(false);
      }
    };

    fetchProduct();
  }, [mode, productId, categories, reset, loadingUnits, defaultUnit]);

  // ========================================
  // CATEGORY CHANGE
  // ========================================

  const handleCategoryChange = (id: string) => {
    setValue("categoryId", id, {
      shouldValidate: true,
    });

    setValue("variantAttributeSlugs", []);
    setValue("productType", "simple");

    setSelectedVariantAttributes([]);
    setGeneratedVariantAttributes([]);
    setVariantError("");

    variants.replace([emptyVariant(defaultUnit)]);
  };

  // ========================================
  // SELECT VARIANT ATTRIBUTES
  // ========================================

  const toggleVariantAttribute = (slug: string, checked: boolean) => {
    setSelectedVariantAttributes((previous) =>
      checked ? [...previous, slug] : previous.filter((item) => item !== slug),
    );

    setVariantError("");
  };

  // ========================================
  // GENERATE VARIANTS
  // ========================================

  const handleGenerateVariants = () => {
    if (!category) return;

    try {
      // কোনো Attribute select না করলে
      // একটি Default Variant তৈরি হবে।

      if (selectedVariantAttributes.length === 0) {
        variants.replace([emptyVariant(defaultUnit)]);

        setValue("variantAttributeSlugs", []);
        setValue("productType", "simple");

        setGeneratedVariantAttributes([]);
        setVariantError("");
        return;
      }

      const selectedAttributes = availableVariantAttributes.filter(
        (attribute) => selectedVariantAttributes.includes(attribute.slug),
      );

      const combinations = generateCombinations(selectedAttributes);

      const newVariants = combinations.map((combination) => {
        const variantName = selectedAttributes
          .map((attribute) => combination[attribute.slug])
          .join(" - ");

        return emptyVariant(defaultUnit, variantName, combination);
      });

      variants.replace(newVariants);

      setValue("variantAttributeSlugs", selectedVariantAttributes);

      setValue("productType", "variable");

      setGeneratedVariantAttributes([...selectedVariantAttributes]);

      setVariantError("");
    } catch (error) {
      setVariantError(
        error instanceof Error ? error.message : "Variant তৈরি করা যায়নি",
      );
    }
  };

  const variantsNeedRegeneration =
    JSON.stringify([...selectedVariantAttributes].sort()) !==
    JSON.stringify([...generatedVariantAttributes].sort());

  // ========================================
  // ADD IMAGES AND UPLOAD TO CLOUDINARY
  // ========================================

  const addImages = async (list: FileList | null) => {
    if (!list) return;

    const all = Array.from(list);

    const valid = all.filter(
      (file) =>
        file.type.startsWith("image/") &&
        file.size <= MAX_SIZE_MB * 1024 * 1024,
    );

    if (valid.length < all.length) {
      setImageError(`শুধু ${MAX_SIZE_MB}MB এর মধ্যে Image দেওয়া যাবে।`);
    } else {
      setImageError("");
    }

    const available = MAX_IMAGES - images.length;
    const picked = valid.slice(0, available);

    if (picked.length < valid.length) {
      setImageError(`সর্বোচ্চ ${MAX_IMAGES}টা ছবি দেওয়া যাবে।`);
    }

    for (const file of picked) {
      const localPreview = URL.createObjectURL(file);
      const id = crypto.randomUUID();

      const temporaryImage: ImageItem = {
        id,
        url: "",
        publicId: "",
        preview: localPreview,
        uploading: true,
      };

      setImages((previous) => [...previous, temporaryImage]);

      try {
        const uploaded = await uploadImage(file);

        setImages((previous) =>
          previous.map((item) =>
            item.id === id
              ? {
                  ...item,
                  url: uploaded.url,
                  publicId: uploaded.publicId,
                  uploading: false,
                }
              : item,
          ),
        );
      } catch (error) {
        URL.revokeObjectURL(localPreview);

        setImages((previous) => previous.filter((item) => item.id !== id));

        setImageError(
          error instanceof Error ? error.message : "Image upload failed",
        );
      }
    }
  };

  // ========================================
  // REMOVE IMAGE
  // ========================================

  const removeImage = async (item: ImageItem) => {
    if (item.uploading) return;

    try {
      setImageError("");

      // Cloudinary public ID থাকলে destroy API call হবে।
      if (item.publicId) {
        await destroyImage(item.publicId);
      }

      if (item.preview.startsWith("blob:")) {
        URL.revokeObjectURL(item.preview);
      }

      setImages((previous) => previous.filter((image) => image.id !== item.id));
    } catch (error) {
      setImageError(
        error instanceof Error ? error.message : "Image delete করা যায়নি",
      );
    }
  };

  // ========================================
  // MAKE COVER
  // ========================================

  const makeCover = (item: ImageItem) => {
    setImages((previous) => [
      item,
      ...previous.filter((image) => image.id !== item.id),
    ]);
  };

  // ========================================
  // SUBMIT PRODUCT
  // ========================================

  const submit = async (data: FormValues) => {
    try {
      setPageError("");
      setPageSuccess("");

      if (images.some((image) => image.uploading)) {
        throw new Error("সব Image upload শেষ হওয়া পর্যন্ত অপেক্ষা করুন।");
      }

      if (variantsNeedRegeneration) {
        throw new Error(
          "Variant Attribute পরিবর্তন হয়েছে। Generate Variants করুন।",
        );
      }

      const payload = {
        name: data.name,
        slug: data.slug,
        categoryId: data.categoryId,
        productType: data.productType,
        description: data.description || "",
        shortDescription: data.shortDescription || "",

        // Variant Attribute নির্বাচন এবং প্রতিটি Variant-এর value
        variantAttributeSlugs: data.variantAttributeSlugs,

        variants: data.variants.map((variant) => ({
          ...variant,
          salePrice: variant.salePrice === "" ? null : variant.salePrice,
        })),

        isFeatured: data.isFeatured,

        // Backend Boolean status অনুযায়ী পাঠানো হচ্ছে।
        status: data.status === "active",

        metaTitle: data.metaTitle || "",
        metaDescription: data.metaDescription || "",
        metaKeywords: data.metaKeywords || "",

        // Cloudinary Image URL এবং public ID
        images: images.map((image, index) => ({
          imageUrl: image.url,
          publicId: image.publicId,
          sortOrder: index,
          isPrimary: index === 0,
        })),
      };

      const url =
        mode === "edit" && productId
          ? `${API_URL}/products/${productId}`
          : `${API_URL}/products`;

      const res = await fetch(url, {
        method: mode === "edit" && productId ? "PUT" : "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Product save করা যায়নি");
      }

      setPageSuccess(
        mode === "edit"
          ? "Product successfully updated!"
          : "Product successfully created!",
      );

      if (mode === "create") {
        reset({
          name: "",
          slug: "",
          categoryId: "",
          productType: "simple",
          description: "",
          shortDescription: "",
          variantAttributeSlugs: [],
          variants: [emptyVariant(defaultUnit)],
          isFeatured: false,
          status: "draft",
          metaTitle: "",
          metaDescription: "",
          metaKeywords: "",
        });

        setSelectedVariantAttributes([]);
        setGeneratedVariantAttributes([]);
        setImages([]);
        setTab("general");
      }
    } catch (error) {
      setPageError(
        error instanceof Error ? error.message : "Product save করা যায়নি",
      );
    }
  };

  // ========================================
  // DELETE PRODUCT
  // ========================================

  const handleDeleteProduct = async () => {
    if (!productId) return;

    const confirmed = window.confirm(
      "আপনি কি নিশ্চিত এই Product delete করতে চান?",
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setPageError("");

      const res = await fetch(`${API_URL}/products/${productId}`, {
        method: "DELETE",
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Product delete করা যায়নি");
      }

      window.location.href = "/dashboard/products";
    } catch (error) {
      setPageError(
        error instanceof Error ? error.message : "Product delete করা যায়নি",
      );
    } finally {
      setDeleting(false);
    }
  };

  // ========================================
  // ERROR HANDLING
  // ========================================

  const tabHasError = (id: Tab) =>
    (id === "general" && !!(errors.name || errors.slug || errors.categoryId)) ||
    (id === "variants" && !!errors.variants);

  const onInvalid = (e: FieldErrors<FormInput>) => {
    if (e.name || e.slug || e.categoryId) {
      setTab("general");
    } else if (e.variants) {
      setTab("variants");
    }
  };

  // ========================================
  // LOADING
  // ========================================

  if (loadingProduct) {
    return (
      <div className={`${card} flex items-center justify-center gap-3 py-16`}>
        <Loader2 className="animate-spin text-primary" />
        <span className="text-sm text-gray-500">Product loading...</span>
      </div>
    );
  }

  // ========================================
  // UI
  // ========================================

  return (
    <form
      onSubmit={handleSubmit(submit, onInvalid)}
      className="mx-auto max-w-6xl space-y-5"
    >
      {/* HEADER */}

      <div
        className={`${card} flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-light-bg to-white`}
      >
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/products"
            aria-label="Back"
            className={`${ghostBtn} !p-2.5`}
          >
            <ArrowLeft size={18} />
          </Link>

          <div>
            <h1 className="text-xl font-bold text-gray-900">
              {mode === "create" ? "Create Product" : "Edit Product"}
            </h1>

            <p className="text-sm text-gray-500">
              Manage your product information, variants and images.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {mode === "edit" && productId && (
            <button
              type="button"
              onClick={handleDeleteProduct}
              disabled={deleting}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 disabled:opacity-50"
            >
              {deleting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Trash2 size={16} />
              )}
              Delete
            </button>
          )}

          <Link href="/dashboard/products" className={ghostBtn}>
            Cancel
          </Link>

          <button
            type="submit"
            disabled={
              isSubmitting ||
              loadingCategories ||
              loadingUnits ||
              units.length === 0 ||
              categories.length === 0 ||
              variantsNeedRegeneration
            }
            className={primaryBtn}
          >
            {isSubmitting ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            Save Product
          </button>
        </div>
      </div>

      {/* GLOBAL MESSAGES */}

      {pageError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
          {pageError}
        </div>
      )}

      {pageSuccess && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {pageSuccess}
        </div>
      )}

      {/* CATEGORY */}

      <div className={card}>
        <h2 className="mb-3 font-semibold text-gray-900">Product Category</h2>

        {loadingCategories ? (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Loader2 size={16} className="animate-spin" />
            Loading categories...
          </div>
        ) : categoryError ? (
          <p className="text-sm text-red-500">{categoryError}</p>
        ) : categories.length === 0 ? (
          <div>
            <p className="text-sm text-gray-500">
              কোনো Category পাওয়া যায়নি। আগে Category তৈরি করুন।
            </p>

            <Link
              href="/dashboard/categories"
              className="mt-3 inline-block text-sm font-semibold text-primary"
            >
              Create Category →
            </Link>
          </div>
        ) : (
          <Field label="Select Category *" error={errors.categoryId?.message}>
            <select
              {...register("categoryId")}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className={input}
              disabled={mode === "edit"}
            >
              <option value="">Select Category</option>

              {categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Field>
        )}

        {mode === "edit" && (
          <p className="mt-2 text-xs text-gray-400">
            Edit করার সময় Category পরিবর্তন করা যাচ্ছে না।
          </p>
        )}
      </div>

      {/* TABS */}

      <div className="flex gap-2 overflow-x-auto rounded-2xl border border-gray-100 bg-white p-2 shadow-sm">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`relative flex flex-1 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-3 text-sm font-medium transition ${
                active
                  ? "bg-primary text-white shadow-md shadow-primary/30"
                  : "text-gray-500 hover:bg-light-bg hover:text-primary"
              }`}
            >
              <Icon size={16} />
              {item.label}

              {tabHasError(item.id) && (
                <span className="absolute right-2 top-2 size-2 rounded-full bg-red-500 ring-2 ring-white" />
              )}
            </button>
          );
        })}
      </div>

      <div key={tab} className="animate-fade-up">
        {/* ================================== */}
        {/* GENERAL */}
        {/* ================================== */}

        {tab === "general" && (
          <div className="grid items-start gap-5 lg:grid-cols-3">
            <div className={`${card} space-y-5 lg:col-span-2`}>
              <h2 className="font-semibold text-gray-900">Basic Information</h2>

              <Field label="Product Name *" error={errors.name?.message}>
                <input
                  {...register("name")}
                  className={input}
                  placeholder="Enter product name"
                />
              </Field>

              <Field label="Product Slug *" error={errors.slug?.message}>
                <input
                  {...register("slug")}
                  className={input}
                  placeholder="product-slug"
                />
              </Field>

              <Field label="Short Description">
                <textarea
                  {...register("shortDescription")}
                  rows={3}
                  className={input}
                  placeholder="Short description..."
                />
              </Field>

              <Field label="Full Description">
                <textarea
                  {...register("description")}
                  rows={6}
                  className={input}
                  placeholder="Detailed product description..."
                />
              </Field>
            </div>

            <div className={`${card} space-y-5`}>
              <h2 className="font-semibold text-gray-900">Publish</h2>

              <Field label="Product Type">
                <select {...register("productType")} className={input} disabled>
                  <option value="simple">Simple Product</option>
                  <option value="variable">Variable Product</option>
                </select>

                <p className="mt-1 text-xs text-gray-400">
                  Variant Attribute নির্বাচন করলে Product Type অটোমেটিক Variable
                  হবে।
                </p>
              </Field>

              <Field label="Status">
                <select {...register("status")} className={input}>
                  <option value="draft">Draft</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </Field>

              <label className="flex cursor-pointer items-center justify-between rounded-xl bg-light-bg p-4">
                <span className="text-sm font-medium text-gray-700">
                  Featured Product
                </span>

                <input
                  type="checkbox"
                  {...register("isFeatured")}
                  className="peer sr-only"
                />

                <span className="relative h-6 w-11 rounded-full bg-gray-300 transition after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:bg-primary peer-checked:after:translate-x-5" />
              </label>
            </div>

            {/* SEO */}
          </div>
        )}

        {/* ================================== */}
        {/* VARIANTS */}
        {/* ================================== */}

        {tab === "variants" && (
          <div className="space-y-5">
            {/* ATTRIBUTE SELECTION */}

            <div className={card}>
              <h2 className="font-semibold text-gray-900">
                Select Variant Attributes
              </h2>

              <p className="mb-4 mt-1 text-sm text-gray-500">
                কোনো Attribute না নিলেও হবে। একটি অথবা একাধিক Attribute নির্বাচন
                করতে পারো।
              </p>

              {!category ? (
                <p className="text-sm text-gray-500">
                  প্রথমে Category নির্বাচন করুন।
                </p>
              ) : availableVariantAttributes.length === 0 ? (
                <p className="text-sm text-gray-500">
                  এই Category-তে Variant তৈরির মতো Attribute নেই। Category-তে
                  আগে Options যোগ করুন।
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {availableVariantAttributes.map((attribute) => {
                    const checked = selectedVariantAttributes.includes(
                      attribute.slug,
                    );

                    return (
                      <label
                        key={attribute.slug}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                          checked
                            ? "border-primary bg-light-bg"
                            : "border-gray-200 hover:border-primary"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            toggleVariantAttribute(
                              attribute.slug,
                              e.target.checked,
                            )
                          }
                          className="mt-1 size-4 accent-primary"
                        />

                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-800">
                            {attribute.name}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {attribute.options?.join(", ")}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}

              {category && (
                <div className="mt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleGenerateVariants}
                    className={primaryBtn}
                  >
                    <RefreshCw size={16} />
                    {selectedVariantAttributes.length === 0
                      ? "Use Single Variant"
                      : "Generate Variants"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedVariantAttributes([]);
                      setVariantError("");
                    }}
                    className={ghostBtn}
                  >
                    Clear Selection
                  </button>
                </div>
              )}

              {variantError && (
                <p className="mt-3 text-sm text-red-500">{variantError}</p>
              )}

              {variantsNeedRegeneration && (
                <p className="mt-3 text-sm text-amber-600">
                  Attribute নির্বাচন পরিবর্তন হয়েছে। Generate Variants বাটনে
                  ক্লিক করো।
                </p>
              )}
            </div>

            {/* VARIANT LIST */}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-gray-900">
                  Variants & Stock
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  প্রতিটি Variant-এর SKU, Stock এবং Price সেট করো।
                </p>
              </div>

              <span className="rounded-full bg-light-bg px-3 py-1 text-sm font-semibold text-primary">
                {variants.fields.length} Variants
              </span>
            </div>

            {variantsNeedRegeneration ? (
              <div className={card}>
                <p className="text-sm text-gray-500">
                  নতুন Attribute Selection অনুযায়ী Variant তৈরি করতে Generate
                  Variants বাটনে ক্লিক করো।
                </p>
              </div>
            ) : (
              variants.fields.map((field, index) => (
                <div
                  key={field.id}
                  className={`${card} space-y-5 border-l-4 !border-l-primary`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-medium text-gray-400">
                        VARIANT #{index + 1}
                      </span>

                      <h3 className="mt-1 text-lg font-bold text-gray-900">
                        {field.name}
                      </h3>
                    </div>

                    {variants.fields.length > 1 && (
                      <button
                        type="button"
                        onClick={() => variants.remove(index)}
                        className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                      >
                        <Trash2 size={17} />
                      </button>
                    )}
                  </div>

                  {/* ATTRIBUTE VALUES */}

                  {selectedVariantAttributes.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {selectedVariantAttributes.map((slug) => {
                        const attribute = categoryAttributes.find(
                          (item) => item.slug === slug,
                        );

                        const value = field.attributes?.[slug];

                        if (!attribute) return null;

                        return (
                          <span
                            key={slug}
                            className="rounded-lg bg-light-bg px-3 py-2 text-xs text-gray-700"
                          >
                            <strong>{attribute.name}:</strong> {value}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* SKU AND UNIT */}

                  <div className="grid gap-4 md:grid-cols-2">
                    <Field
                      label="SKU *"
                      error={errors.variants?.[index]?.sku?.message}
                    >
                      <input
                        {...register(`variants.${index}.sku`)}
                        className={input}
                        placeholder="VB-001"
                      />
                    </Field>

                    <Field
                      label="Unit"
                      error={errors.variants?.[index]?.unit?.message}
                    >
                      <select
                        {...register(`variants.${index}.unit`)}
                        className={input}
                        disabled={loadingUnits || units.length === 0}
                      >
                        {loadingUnits ? (
                          <option value="">Loading Units...</option>
                        ) : units.length === 0 ? (
                          <option value="">কোনো Unit পাওয়া যায়নি</option>
                        ) : (
                          units.map((unit) => (
                            <option key={unit.id} value={unit.name}>
                              {unit.name} ({unit.symbol})
                            </option>
                          ))
                        )}
                      </select>

                      {unitError && (
                        <span className="mt-1 block text-xs text-red-500">
                          {unitError}
                        </span>
                      )}
                    </Field>
                  </div>

                  {/* PRICE AND STOCK */}

                  <div className="border-t border-dashed border-gray-200 pt-4">
                    <h4 className="mb-3 text-sm font-semibold text-gray-700">
                      Stock & Pricing
                    </h4>

                    <div className="grid gap-4 md:grid-cols-3">
                      <Field
                        label="Cost Price"
                        error={errors.variants?.[index]?.costPrice?.message}
                      >
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          {...register(`variants.${index}.costPrice`)}
                          className={input}
                        />
                      </Field>

                      <Field
                        label="Regular Price *"
                        error={errors.variants?.[index]?.regularPrice?.message}
                      >
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          {...register(`variants.${index}.regularPrice`)}
                          className={input}
                        />
                      </Field>

                      <Field
                        label="Sale Price"
                        error={errors.variants?.[index]?.salePrice?.message}
                      >
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          {...register(`variants.${index}.salePrice`)}
                          className={input}
                        />
                      </Field>

                      <Field
                        label="Stock Quantity"
                        error={errors.variants?.[index]?.stockQuantity?.message}
                      >
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          {...register(`variants.${index}.stockQuantity`)}
                          className={input}
                        />
                      </Field>

                      <Field
                        label="Low Stock Alert"
                        error={errors.variants?.[index]?.lowStockAlert?.message}
                      >
                        <input
                          type="number"
                          min="0"
                          {...register(`variants.${index}.lowStockAlert`)}
                          className={input}
                        />
                      </Field>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ================================== */}
        {/* MEDIA */}
        {/* ================================== */}

        {tab === "media" && (
          <div className={`${card} space-y-4`}>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-gray-900">Product Images</h2>

                <p className="mt-1 text-xs text-gray-500">
                  ছবি Cloudinary-তে upload হবে।
                </p>
              </div>

              <span className="rounded-full bg-light-bg px-3 py-1 text-xs font-semibold text-primary">
                {images.length} / {MAX_IMAGES}
              </span>
            </div>

            {images.length < MAX_IMAGES && (
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  void addImages(e.dataTransfer.files);
                }}
                className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-10 text-center transition ${
                  dragging
                    ? "scale-[1.01] border-primary bg-light-bg"
                    : "border-gray-200 hover:border-primary hover:bg-light-bg/60"
                }`}
              >
                <span className="rounded-full bg-light-bg p-4 text-primary">
                  <UploadCloud size={30} />
                </span>

                <span className="mt-3 text-sm font-semibold text-gray-800">
                  ছবি টেনে আনুন অথবা ক্লিক করে বেছে নিন
                </span>

                <span className="mt-1 text-xs text-gray-500">
                  PNG, JPG, WEBP · প্রতিটি সর্বোচ্চ {MAX_SIZE_MB}MB · মোট{" "}
                  {MAX_IMAGES}টা
                </span>

                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    void addImages(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
            )}

            {imageError && (
              <p role="alert" className="text-sm text-red-500">
                {imageError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {Array.from({ length: MAX_IMAGES }, (_, index) => {
                const item = images[index];

                if (!item) {
                  return (
                    <div
                      key={`empty-${index}`}
                      className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-gray-200 text-gray-300"
                    >
                      <ImagePlus size={22} />

                      <span className="text-xs">
                        {index === 0 ? "Cover" : `Image ${index + 1}`}
                      </span>
                    </div>
                  );
                }

                return (
                  <div
                    key={item.id}
                    className="group relative aspect-square overflow-hidden rounded-xl border border-gray-200"
                  >
                    <img
                      src={item.preview}
                      alt={`Product ${index + 1}`}
                      className="size-full object-cover"
                    />

                    {item.uploading && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 text-white">
                        <Loader2 size={24} className="animate-spin" />
                        <span className="mt-2 text-xs">Uploading...</span>
                      </div>
                    )}

                    {!item.uploading && (
                      <>
                        {index === 0 ? (
                          <span className="absolute bottom-2 left-2 rounded-full bg-primary px-2 py-0.5 text-xs text-white">
                            Cover
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => makeCover(item)}
                            className="absolute bottom-2 left-2 flex cursor-pointer items-center gap-1 rounded-full bg-white px-2 py-0.5 text-xs text-gray-700 shadow"
                          >
                            <Star size={11} />
                            Cover করুন
                          </button>
                        )}

                        <button
                          type="button"
                          aria-label="Remove image"
                          onClick={() => void removeImage(item)}
                          className="absolute right-2 top-2 cursor-pointer rounded-full bg-white p-1.5 text-red-500 shadow"
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* FOOTER */}

      <div className={`${card} !p-4`}>
        <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-gray-100">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{
              width: `${((tabIndex + 1) / tabs.length) * 100}%`,
            }}
          />
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            disabled={tabIndex === 0}
            onClick={() => setTab(tabs[tabIndex - 1].id)}
            className={ghostBtn}
          >
            <ArrowLeft size={16} />
            Previous
          </button>

          <span className="text-xs text-gray-400">
            {tabIndex + 1} / {tabs.length}
          </span>

          {tabIndex < tabs.length - 1 ? (
            <button
              type="button"
              onClick={() => setTab(tabs[tabIndex + 1].id)}
              className={primaryBtn}
            >
              Next
              <ArrowRight size={16} />
            </button>
          ) : (
            <button
              type="submit"
              disabled={
                isSubmitting ||
                loadingCategories ||
                loadingUnits ||
                units.length === 0 ||
                !category ||
                variantsNeedRegeneration
              }
              className={primaryBtn}
            >
              {isSubmitting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              Save Product
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
