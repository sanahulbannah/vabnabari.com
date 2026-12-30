import type { Request, Response } from "express";
import prisma from "../lib/prisma.ts";




export const getSettings = async (req: Request, res: Response) => {
    try {
        let setting = await prisma.storeSetting.findUnique({
            where: {
                id: "store"
            }
        })
        if (!setting) {
            setting = await prisma.storeSetting.create({
                data: {
                    id: "store"
                }
            })
        }
        return res.status(200).json(setting)
    }
    catch {
        return res.status(500).json({
            message: "Settings আনতে সমস্যা হয়েছে।",
        });
    }
}


const ALLOWED_SETTING_FIELDS = [
    "storeName",
    "storeEmail",
    "phone",
    "address",
    "description",
    "logoUrl",
    "logoPublicId",
    "currency",
    "timezone",
    "language",
    "dateFormat",
    "primaryColor",
    "orderPrefix",
    "minimumOrder",
    "lowStockThreshold",
    "reserveStock",
    "guestCheckout",
    "customerRegistration",
    "orderEmail",
    "orderSms",
    "lowStockNotification",
    "twoFactor",
    "sessionTimeout",
    "maintenanceMode",
] as const;

export const updateSetting = async (req: Request, res: Response) => {
    try {
        const body = (req.body ?? {}) as Record<string, unknown>;
        const data: Record<string, unknown> = {};

        for (const field of ALLOWED_SETTING_FIELDS) {
            if (body[field] !== undefined) {
                data[field] = body[field];
            }
        }

        const setting = await prisma.storeSetting.upsert({
            where: {
                id: "store"
            },
            update: data,
            create: {
                id: "store",
                ...data
            }
        })
        res.status(200).json({
            message: "Settings সফলভাবে আপডেট হয়েছে।",
            setting
        })
    } catch {
        res.status(500).json({
            message: "Settings আপডেট করা যায়নি।",
        });
    }
}