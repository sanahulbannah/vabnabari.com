import type { Request, Response } from "express";
import prisma from "../lib/prisma.ts";




export async function getAllUnits(req: Request, res: Response) {
    try {
        const units = await prisma.unit.findMany({
            orderBy: {
                createdAt: "desc"
            }
        })
        if (!units) {
            return res.status(401).json({ success: false, message: "units not found" })
        }
        const data = units.map((item) => ({ ...item, id: String(item.id) }))
        res.status(200).json({ success: true, data })
    } catch (error) {
        console.error("GET UNITS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: error instanceof Error
                ? error.message
                : "Something went wrong",
        });
    }
}


export async function updateUnit(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const { name, conversionFactor, dimension, status, symbol } = req.body;

        if (!id) {
            return res.status(400).json({
                success: false,
                message: "id is required"
            });
        }

        const unit = await prisma.unit.update({
            where: {
                id: BigInt(id as string)
            },
            data: {
                name: name.trim(),
                symbol: symbol.trim(),
                dimension: dimension.trim(),
                conversionFactor: conversionFactor ?? null,
                status: status ?? true,
            }
        });

        const data = {
            ...unit,
            id: unit.id.toString(),
        };

        return res.status(200).json({
            success: true,
            data
        });

    } catch (error) {
        console.error("UPDATE UNIT ERROR:", error);

        return res.status(500).json({
            success: false,
            message: error instanceof Error
                ? error.message
                : "Something went wrong",
        });
    }
}


export async function createUnits(req: Request, res: Response) {

    try {
        const { name, conversionFactor, dimension, status, symbol } = req.body
        const units = await prisma.unit.create({
            data: {
                name: name.trim(),
                symbol: symbol.trim(),
                dimension: dimension.trim(),
                conversionFactor: conversionFactor ?? null,
                status: status ?? true,
            }
        })
        if (!units) {
            return res.status(400).json({ success: false, message: "something went wrong" })
        }
        const data = {
            ...units,
            id: units.id.toString(),
        };

        res.status(201).json({ success: true, data })
    } catch (error) {
        console.error("GET UNITS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: error instanceof Error
                ? error.message
                : "Something went wrong",
        });
    }
}


export async function deleteunit(req: Request, res: Response) {
    try {
        const { id } = req.params
        if (!id) {
            return res.status(400).json({ success: false, message: "id is required" })
        }
        await prisma.unit.delete({
            where: {
                id: BigInt(id as string)
            }
        })
        res.status(200).json({ success: true, message: "deleted success fully" })
    } catch (error) {
        console.error("GET UNITS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: error instanceof Error
                ? error.message
                : "Something went wrong",
        });
    }
}

export async function getSingleeunit(req: Request, res: Response) {
    try {
        const { id } = req.params
        if (!id) {
            return res.status(400).json({ success: false, message: "id is required" })
        }
       const unit =  await prisma.unit.findUnique({
            where: {
                id: BigInt(id as string)
            }
        })
        res.status(200).json({ success: true, unit})
    } catch (error) {
        console.error("GET UNITS ERROR:", error);

        return res.status(500).json({
            success: false,
            message: error instanceof Error
                ? error.message
                : "Something went wrong",
        });
    }
}