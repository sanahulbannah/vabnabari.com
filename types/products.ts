export type Category = {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
};

export type Variant = {
  id: string;
  name?: string | null;
  sku?: string | null;
  barcode?: string | null;
  status?: boolean;
  stockQuantity?: number | string | null;
  reservedQuantity?: number | string | null;
  variantSellingUnitByVariantId?: VariantSellingUnit[];
};

export type VariantSellingUnit = {
  id: string;
  label: string;
  status?: boolean;
  conversionFactor?: number | string | null;
  minQuantity?: number | string | null;
  maxQuantity?: number | string | null;
  quantityStep?: number | string | null;
  isDefault?: boolean;
  salePrice?: number | string | null;
  regularPrice?: number | string | null;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  category?: Category | null;
  description?: string | null;
  shortDescription?: string | null;
  thumbnail?: string | null;
  status: boolean;
  createdAt: string;
  productImageByProductId?: { id: string; imageUrl?: string; image?: string }[];
  productVariantByProductId?: Variant[];
};

export const getImages = (p: Product): string[] =>
  [
    p.thumbnail,
    ...(p.productImageByProductId ?? []).map((i) => i.imageUrl ?? i.image),
  ].filter((src): src is string => Boolean(src));

export const getPrice = (v?: Variant) => {
  const sellingUnit = v?.variantSellingUnitByVariantId?.[0];
  return Number(sellingUnit?.salePrice ?? sellingUnit?.regularPrice ?? 0);
};

export const inStockVariant = (v?: Variant) =>
  v?.status !== false &&
  Number(v?.stockQuantity ?? 0) - Number(v?.reservedQuantity ?? 0) > 0;
