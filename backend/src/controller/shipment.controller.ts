
import type { Request, Response } from "express";
import prisma from "../lib/prisma.ts";

export async function updateShipment(req: Request, res: Response) {
    try {
        const orderId = BigInt(req.params.id as string);

        const {
            courierName,
            trackingNumber,
            consignmentId,
            deliveryCharge,
            codAmount,
            status,
            shippedAt,
            deliveredAt,
        } = req.body;

        const shipment = await prisma.shipment.findUnique({
            where: { orderId },
        });

        if (!shipment) {
            return res.status(404).json({
                success: false,
                message: "Shipment not found",
            });
        }

        const data: any = {};

        if (courierName !== undefined) data.courierName = courierName;
        if (trackingNumber !== undefined) data.trackingNumber = trackingNumber;
        if (consignmentId !== undefined) data.consignmentId = consignmentId;
        if (deliveryCharge !== undefined) data.deliveryCharge = deliveryCharge;
        if (codAmount !== undefined) data.codAmount = codAmount;
        if (status !== undefined) data.status = status;

        if (shippedAt !== undefined) {
            data.shippedAt = shippedAt ? new Date(shippedAt) : null;
        }

        if (deliveredAt !== undefined) {
            data.deliveredAt = deliveredAt ? new Date(deliveredAt) : null;
        }

        const updatedShipment = await prisma.shipment.update({
            where: { orderId },
            data,
        });

        return res.status(200).json({
            success: true,
            message: "Shipment updated successfully",
            data: {
                ...updatedShipment,
                id: updatedShipment.id.toString(),
                orderId: updatedShipment.orderId.toString(),
            },
        });

    } catch (error) {
        console.log(error);

        return res.status(500).json({
            success: false,
            message: "Failed to update shipment",
        });
    }
}
