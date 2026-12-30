
import type { Request, Response } from "express";
import { Prisma } from "../generated/prisma/client.ts";
import prisma from "../lib/prisma.ts";
import type { AuthRequest } from "../middleware/auth.middleware.ts";

type CommissionType = "fixed" | "percentage";

function serializeData<T>(value: T): T {
    return JSON.parse(
        JSON.stringify(value, (_key, nestedValue) =>
            typeof nestedValue === "bigint" ? nestedValue.toString() : nestedValue,
        ),
    ) as T;
}

function optionalId(value: unknown) {
    if (value === undefined || value === null || value === "") return null;

    try {
        const id = BigInt(String(value));
        return id > BigInt(0) ? id : null;
    } catch {
        return null;
    }
}

function optionalDate(value: unknown) {
    if (value === undefined || value === null || value === "") return null;

    const date = new Date(String(value));
    return Number.isNaN(date.getTime()) ? null : date;
}

function optionalDecimal(value: unknown) {
    if (value === undefined || value === null || value === "") return null;
    return new Prisma.Decimal(String(value));
}

function getRuleInput(body: Record<string, unknown>) {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const commissionType: CommissionType =
        body.commissionType === "fixed" ? "fixed" : "percentage";
    const calculationBasis =
        body.calculationBasis === "per_order" ? "per_order" : "order_amount";
    const commissionValue = Number(body.commissionValue);
    const priority = Number(body.priority ?? 0);

    if (!name) throw new Error("Rule name is required");
    if (!Number.isFinite(commissionValue) || commissionValue <= 0) {
        throw new Error("Commission value must be greater than 0");
    }
    if (commissionType === "fixed" && calculationBasis !== "per_order") {
        throw new Error("Fixed commission must use per_order basis");
    }
    if (commissionType === "percentage" && calculationBasis !== "order_amount") {
        throw new Error("Percentage commission must use order_amount basis");
    }
    if (!Number.isInteger(priority) || priority < 0) {
        throw new Error("Priority must be a non-negative number");
    }

    const effectiveFrom = optionalDate(body.effectiveFrom);
    const effectiveUntil = optionalDate(body.effectiveUntil);

    if (effectiveFrom && effectiveUntil && effectiveUntil < effectiveFrom) {
        throw new Error("Effective until cannot be before effective from");
    }

    return {
        name,
        moderatorId: optionalId(body.moderatorId),
        categoryId: optionalId(body.categoryId),
        productId: optionalId(body.productId),
        variantId: optionalId(body.variantId),
        commissionUnitId: optionalId(body.commissionUnitId),
        orderSource:
            typeof body.orderSource === "string" && body.orderSource.trim()
                ? body.orderSource.trim()
                : null,
        commissionType,
        calculationBasis,
        commissionValue: new Prisma.Decimal(String(body.commissionValue)),
        minOrderAmount: optionalDecimal(body.minOrderAmount),
        maxCommission: optionalDecimal(body.maxCommission),
        priority,
        effectiveFrom,
        effectiveUntil,
        status: typeof body.status === "boolean" ? body.status : true,
    };
}

function parseId(value: unknown) {
    try {
        const id = BigInt(String(value));
        return id > BigInt(0) ? id : null;
    } catch {
        return null;
    }
}

export async function createCommssionRules(req: AuthRequest, res: Response) {
    try {
        if (!req.authUser?.businessUserId) {
            return res.status(401).json({
                success: false,
                message: "Authentication is required",
            });
        }

        const data = getRuleInput(req.body as Record<string, unknown>);
        const rule = await prisma.commissionRule.create({
            data: {
                ...data,
                createdBy: BigInt(req.authUser.businessUserId),
            },
        });

        return res.status(201).json({
            success: true,
            message: "Commission rule created successfully",
            data: serializeData(rule),
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to create commission rule";
        return res.status(message.startsWith("Rule ") || message.startsWith("Commission") || message.startsWith("Fixed") || message.startsWith("Percentage") || message.startsWith("Priority") || message.startsWith("Effective") ? 400 : 500).json({
            success: false,
            message,
        });
    }
}

export async function getAllCommissionRules(_req: Request, res: Response) {
    try {
        const rules = await prisma.commissionRule.findMany({
            orderBy: { createdAt: "desc" },
            include: {
                moderator: true,
                category: true,
                product: true,
                variant: true,
                commissionUnit: true,
            },
        });

        return res.status(200).json({
            success: true,
            data: serializeData(
                rules.map((rule) => ({
                    ...rule,
                    moderator: rule.moderator
                        ? { id: rule.moderator.id, name: rule.moderator.name }
                        : null,
                    category: rule.category
                        ? { id: rule.category.id, name: rule.category.name }
                        : null,
                    product: rule.product
                        ? { id: rule.product.id, name: rule.product.name }
                        : null,
                    variant: rule.variant
                        ? { id: rule.variant.id, name: rule.variant.name }
                        : null,
                    commissionUnit: rule.commissionUnit
                        ? { id: rule.commissionUnit.id, name: rule.commissionUnit.name }
                        : null,
                })),
            ),
        });
    } catch (error) {
        console.error("Get commission rules error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to get commission rules",
        });
    }
}

export async function updateCommissionRules(req: AuthRequest, res: Response) {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(400).json({ success: false, message: "Invalid rule id" });
        }

        const data = getRuleInput(req.body as Record<string, unknown>);
        const rule = await prisma.commissionRule.update({
            where: { id },
            data,
        });

        return res.status(200).json({
            success: true,
            message: "Commission rule updated successfully",
            data: serializeData(rule),
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to update commission rule";
        const status = message === "Invalid rule id" ? 400 : message.includes("Record to update not found") ? 404 : 400;
        return res.status(status).json({ success: false, message });
    }
}

export async function deleteCommissionRules(req: Request, res: Response) {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(400).json({ success: false, message: "Invalid rule id" });
        }

        await prisma.commissionRule.delete({ where: { id } });
        return res.status(200).json({
            success: true,
            message: "Commission rule deleted successfully",
        });
    } catch (error) {
        const code = (error as { code?: string }).code;
        const status = code === "P2025" ? 404 : code === "P2003" ? 409 : 500;
        return res.status(status).json({
            success: false,
            message:
                code === "P2003"
                    ? "This rule is already used by a commission and cannot be deleted"
                    : "Failed to delete commission rule",
        });
    }
}
