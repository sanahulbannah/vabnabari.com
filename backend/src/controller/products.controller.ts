import type { Request, Response } from "express";
import type { AuthRequest } from "../middleware/auth.middleware.ts";
import prisma from "../lib/prisma.ts";


function getRouteParam(value: string | string[]): string {
    return Array.isArray(value) ? value[0] : value;
}

function serializeBigInt<T>(value: T): T {
    return JSON.parse(
        JSON.stringify(value, (_key, nestedValue) =>
            typeof nestedValue === "bigint" ? nestedValue.toString() : nestedValue,
        ),
    ) as T;
}





export async function createProduct(req: AuthRequest, res: Response) {
    try {
        const {
            name,
            slug,
            categoryId,
            productType,
            description,
            shortDescription,
            attributes,
            variants,
            images,
            isFeatured,
            status,
            metaTitle,
            metaDescription,
            metaKeywords,
        } = req.body;

        if (!name || !slug || !categoryId || !productType) {
            return res.status(400).json({
                success: false,
                message: "Name, slug, category and product type are required",
            });
        }

        if (!Array.isArray(variants) || variants.length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one variant is required",
            });
        }

        const product = await prisma.$transaction(async (tx) => {
            const newProduct = await tx.product.create({
                data: {
                    name,
                    slug,
                    category: {
                        connect: {
                            id: BigInt(categoryId),
                        },
                    },
                    productType,
                    description,
                    shortDescription,
                    attributes,
                    isFeatured: isFeatured ?? false,
                    status: status ?? true,
                    metaTitle,
                    metaDescription,
                    metaKeywords,
                },
            });

            for (const item of variants) {
                const unit = await tx.unit.findFirst({
                    where: {
                        status: true,
                        OR: [
                            { name: item.unit },
                            { symbol: item.unit },
                        ],
                    },
                });

                if (!unit) {
                    throw new Error(`Unit not found: ${item.unit}`);
                }

                const variant = await tx.productVariant.create({
                    data: {
                        productId: newProduct.id,
                        name: item.name,
                        sku: item.sku,
                        baseUnitId: unit.id,
                        costPrice: item.costPrice ?? 0,
                        stockQuantity: item.stockQuantity ?? 0,
                        lowStockAlert: item.lowStockAlert ?? 0,
                    },
                });

                await tx.variantSellingUnit.create({
                    data: {
                        variantId: variant.id,
                        unitId: unit.id,
                        label: unit.name,
                        conversionFactor: 1,
                        regularPrice: item.regularPrice ?? 0,
                        salePrice: item.salePrice ?? null,
                        isDefault: true,
                    },
                });
            }

            if (Array.isArray(images) && images.length > 0) {
                await tx.productImage.createMany({
                    data: images
                        .filter((image: any) => image?.imageUrl)
                        .map((image: any, index: number) => ({
                            productId: newProduct.id,
                            imageUrl: image.imageUrl,
                            sortOrder: image.sortOrder ?? index,
                            isPrimary: image.isPrimary ?? index === 0,
                        })),
                });
            }

            return newProduct;
        });

        return res.status(201).json({
            success: true,
            message: "Product created successfully",
            data: serializeBigInt(product),
        });

    } catch (error) {
        console.error("CREATE PRODUCT ERROR:", error);

        return res.status(500).json({
            success: false,
            message:
                error instanceof Error
                    ? error.message
                    : "Product creation failed",
        });
    }
}


export async function getAllProducts(req: Request, res: Response) {
    try {
        const data = await prisma.product.findMany({
            where: {
                deletedAt: null,
                status: true,
                category: {
                    status: true,
                },
            },
            include: {
                category: true,
                productVariantByProductId: {
                    include: {
                        baseUnit: true,
                        variantSellingUnitByVariantId: true,
                    },
                },
                productImageByProductId: {
                    orderBy: {
                        sortOrder: "asc",
                    },
                },
            },
            orderBy: {
                createdAt: "desc",
            },
        });

        return res.status(200).json({
            success: true,
            data: serializeBigInt(data),
        });
    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: "Failed to get products",
        });
    }
}



export async function getSingleProduct(req: Request, res: Response) {
    try {
        const data = await prisma.product.findUnique({
            where: {
                id: BigInt(getRouteParam(req.params.id)),
            },
            include: {
                category: true,
                productVariantByProductId: {
                    include: {
                        baseUnit: true,
                        variantSellingUnitByVariantId: {
                            include: {
                                unit: true,
                            },
                        },
                    },
                },
                productImageByProductId: true,
            },
        });

        if (!data || data.deletedAt) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: serializeBigInt(data),
        });
    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: "Failed to get product",
        });
    }
}


export async function updateProduct(req: Request, res: Response) {
    try {
        const id = BigInt(getRouteParam(req.params.id));

        const {
            name,
            slug,
            categoryId,
            productType,
            shortDescription,
            description,
            attributes,
            isFeatured,
            status,
            metaTitle,
            metaDescription,
            metaKeywords,
            images,
        } = req.body;

        const data = await prisma.product.update({
            where: { id },
            data: {
                name,
                slug,
                categoryId: categoryId ? BigInt(categoryId) : undefined,
                productType,
                shortDescription,
                description,
                attributes,
                isFeatured,
                status,
                metaTitle,
                metaDescription,
                metaKeywords,
            },
        });

        if (Array.isArray(images)) {
            await prisma.productImage.deleteMany({
                where: { productId: id },
            });

            if (images.length > 0) {
                await prisma.productImage.createMany({
                    data: images
                        .filter((image) => image?.imageUrl)
                        .map((image, index) => ({
                            productId: id,
                            imageUrl: image.imageUrl,
                            sortOrder: image.sortOrder ?? index,
                            isPrimary: image.isPrimary ?? index === 0,
                        })),
                });
            }
        }

        return res.status(200).json({
            success: true,
            message: "Product updated successfully",
            data: serializeBigInt(data),
        });
    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: "Failed to update product",
        });
    }
}



export async function deleteProduct(req: Request, res: Response) {
    try {
        const data = await prisma.product.delete({
            where: {
                id: BigInt(getRouteParam(req.params.id)),
            },
        });

        return res.status(200).json({
            success: true,
            message: "Product deleted successfully",
            data: serializeBigInt(data),
        });
    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete product",
        });
    }
}
