import type { Request, Response } from "express";
import { prisma } from "../config/database.ts";





export async function createCategory(req: Request, res: Response) {
    try {
        const { name, slug, parentId, image, description,
            attributeConfig, sortOrder, status } = req.body;

        const category = await prisma.category.create({
            data: {
                name, slug, image, description, attributeConfig, sortOrder, status,
                parentId: parentId ? BigInt(parentId) : null,
            },
        });

        res.status(201).json({
            data: {
                ...category,
                id: category.id.toString(),
                parentId: category.parentId?.toString() ?? null,
            },
        });
    } catch (error) {
        if ((error as { code?: string }).code === "P2002") {
            return res.status(409).json({ message: "এই slug আগে থেকেই আছে" });
        }
        res.status(500).json({ message: "Category তৈরি করা যায়নি" });
    }
}

export async function updateCategory(req: Request, res: Response) {
    try {
        const id = BigInt(req.params.id as string);

        const {
            name,
            slug,
            parentId,
            image,
            description,
            attributeConfig,
            sortOrder,
            status,
        } = req.body;

        if (parentId && BigInt(parentId) === id) {
            return res.status(400).json({
                message: "নিজেকে parent করা যাবে না",
            });
        }

        const category = await prisma.category.update({
            where: { id },
            data: {
                name,
                slug,
                parentId: parentId ? BigInt(parentId) : null,
                image,
                description,
                attributeConfig,
                sortOrder,
                status,
            },
        });

        res.json({
            success: true,
            data: {
                ...category,
                id: category.id.toString(),
                parentId: category.parentId?.toString() ?? null,
            },
        });
    } catch (error) {
        const code = (error as { code?: string }).code;

        if (code === "P2002") {
            return res.status(409).json({
                message: "এই slug আগে থেকেই আছে",
            });
        }

        if (code === "P2025") {
            return res.status(404).json({
                message: "Category পাওয়া যায়নি",
            });
        }

        res.status(500).json({
            message: "Category update করা যায়নি",
        });
    }
}

export async function getAllCategories(req: Request, res: Response) {
    try {
        const categories = await prisma.category.findMany({
            orderBy: {
                createdAt: "desc",
            },
        });

        const data = categories.map((category) => ({
            ...category,
            id: category.id.toString(),
            parentId: category.parentId?.toString() ?? null,
        }));

        res.status(200).json({
            success: true,
            data,
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
            message: "Category আনতে সমস্যা হচ্ছে।",
        });
    }
}


export async function getSingleCategories(req: Request, res: Response) {
    const id = BigInt(req.params.id as string)
    try {
        const data = await prisma.category.findUnique({ where: { id: id } })
        if (!data) {
            return res.status(404).json({
                success: false,
                message: "Category পাওয়া যায়নি",
            });
        }
        res.status(200).json({
            success: true,
            data: {
                ...data,
                id: data.id.toString(),
                parentId: data.parentId?.toString() ?? null,
            },
        });
    } catch (error) {
        if ((error as { code?: string }).code === "P2025") {
            return res.status(404).json({ message: "Category পাওয়া যায়নি" });
        }
        res.status(500).json({ message: "Category পাওয়া যায়নি" });
    }


}



export async function deleteCategory(req: Request, res: Response) {
    try {
        const id = BigInt(String(req.params.id));

        const [children, products, rules] = await Promise.all([
            prisma.category.count({ where: { parentId: id } }),
            prisma.product.count({ where: { categoryId: id } }),
            prisma.commissionRule.count({ where: { categoryId: id } }),
        ]);

        if (children || products || rules) {
            return res.status(409).json({
                message: "এই category-তে sub-category, product বা commission rule আছে, তাই ডিলিট করা যাবে না",
            });
        }

        await prisma.category.delete({ where: { id } });
        res.json({ message: "Category ডিলিট হয়েছে" });
    } catch (error) {
        if ((error as { code?: string }).code === "P2025") {
            return res.status(404).json({ message: "Category পাওয়া যায়নি" });
        }
        res.status(500).json({ message: "Category ডিলিট করা যায়নি" });
    }
}


export async function getCategoryBySlug(req: Request, res: Response) {
    try {
        const slug = String(req.params.slug);

        const category = await prisma.category.findUnique({
            where: { slug },
        });

        if (!category || !category.status) {
            return res.status(404).json({
                success: false,
                message: "Category পাওয়া যায়নি",
            });
        }

        return res.status(200).json({
            success: true,
            data: {
                ...category,
                id: category.id.toString(),
                parentId: category.parentId?.toString() ?? null,
            },
        });
    } catch (error) {
        console.error(error);

        return res.status(500).json({
            success: false,
            message: "Category আনতে সমস্যা হয়েছে",
        });
    }
}