import type { Response } from "express";
import prisma from "../lib/prisma.ts";
import type { AuthRequest } from "../middleware/auth.middleware.ts";

function serializeData<T>(value: T): T {
    return JSON.parse(
        JSON.stringify(value, (_key, nestedValue) =>
            typeof nestedValue === "bigint" ? nestedValue.toString() : nestedValue,
        ),
    ) as T;
}

function parseId(value: unknown) {
    try {
        const id = BigInt(String(value));
        return id > BigInt(0) ? id : null;
    } catch {
        return null;
    }
}

function getStatusFromRequest(req: AuthRequest) {
    const pathStatus = req.params.status;
    const bodyStatus = (req.body as { status?: unknown } | undefined)?.status;
    return pathStatus === "status" ? bodyStatus : pathStatus;
}

function formatCommission(commission: {
    id: bigint;
    moderatorId: bigint;
    moderator: { name: string; phone: string };
    orderId: bigint;
    order: { orderNumber: string };
    orderItemId: bigint | null;
    orderItem: { productName: string } | null;
    ruleId: bigint;
    rule: { name: string };
    ruleSnapshot: unknown;
    commissionRate: { toString(): string };
    eligibleQuantity: { toString(): string } | null;
    baseAmount: { toString(): string };
    commissionAmount: { toString(): string };
    adjustmentAmount: { toString(): string };
    status: string;
    approvedBy: bigint | null;
    approvedAt: Date | null;
    createdAt: Date;
}) {
    return {
        id: commission.id,
        moderatorId: commission.moderatorId,
        moderatorName: commission.moderator?.name ?? "Unknown moderator",
        moderatorPhone: commission.moderator?.phone ?? "",
        orderId: commission.orderId,
        orderNumber: commission.order?.orderNumber ?? "Unknown order",
        orderItemId: commission.orderItemId,
        productName: commission.orderItem?.productName ?? null,
        ruleId: commission.ruleId,
        ruleName: commission.rule?.name ?? "Commission rule",
        ruleSnapshot: commission.ruleSnapshot,
        commissionRate: commission.commissionRate.toString(),
        eligibleQuantity: commission.eligibleQuantity?.toString() ?? null,
        baseAmount: commission.baseAmount.toString(),
        commissionAmount: commission.commissionAmount.toString(),
        adjustmentAmount: commission.adjustmentAmount.toString(),
        status: commission.status,
        approvedBy: commission.approvedBy,
        approvedAt: commission.approvedAt,
        createdAt: commission.createdAt,
    };
}

const commissionInclude = {
    moderator: true,
    order: true,
    orderItem: true,
    rule: true,
} as const;

export async function getAllCommissions(_req: AuthRequest, res: Response) {
    try {
        const commissions = await prisma.commission.findMany({
            include: commissionInclude,
            orderBy: { createdAt: "desc" },
        });

        return res.status(200).json({
            success: true,
            data: serializeData(commissions.map(formatCommission)),
        });
    } catch (error) {
        console.error("Get commissions error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to get commissions",
        });
    }
}

export async function getCommissionById(req: AuthRequest, res: Response) {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(400).json({
                success: false,
                message: "Invalid commission id",
            });
        }

        const commission = await prisma.commission.findUnique({
            where: { id },
            include: commissionInclude,
        });

        if (!commission) {
            return res.status(404).json({
                success: false,
                message: "Commission not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: serializeData(formatCommission(commission)),
        });
    } catch (error) {
        console.error("Get commission error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to get commission",
        });
    }
}

export async function updateCommissionStatus(req: AuthRequest, res: Response) {
    try {
          const id = parseId(req.params.id);
        const status = req.body.status;

        if (!id || (status !== "approved" && status !== "rejected")) {
            return res.status(400).json({
                success: false,
                message: "Invalid commission id or status",
            });
        }

        if (!req.authUser?.businessUserId) {
            return res.status(401).json({
                success: false,
                message: "Authentication is required",
            });
        }

        const existing = await prisma.commission.findUnique({ where: { id } });
        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Commission not found",
            });
        }

        if (existing.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: "Only pending commissions can be updated",
            });
        }

        const commission = await prisma.commission.update({
            where: { id },
            data: {
                status,
                approvedBy: BigInt(req.authUser.businessUserId),
                approvedAt: new Date(),
            },
            include: commissionInclude,
        });

        return res.status(200).json({
            success: true,
            message: `Commission ${status} successfully`,
            data: serializeData(formatCommission(commission)),
        });
    } catch (error) {
        console.error("Update commission status error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update commission status",
        });
    }
}
