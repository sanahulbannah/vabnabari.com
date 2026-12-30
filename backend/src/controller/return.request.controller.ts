

import type { Response } from "express";
import prisma from "../lib/prisma.ts";
import type { AuthRequest } from "../middleware/auth.middleware.ts";

function serializeBigInt<T>(data: T): T {
  return JSON.parse(
    JSON.stringify(data, (_key, value) =>
      typeof value === "bigint" ? value.toString() : value,
    ),
  ) as T;
}

export async function createOrderReturn(req: AuthRequest, res: Response) {
  try {
    const { orderId, orderItemId, quantity, reason } = req.body;

    if (!req.authUser?.businessUserId) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required",
      });
    }

    if (!orderId || !orderItemId || !quantity) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    const orderItem = await prisma.orderItem.findFirst({
      where: {
        id: BigInt(orderItemId),
        orderId: BigInt(orderId),
      },
    });

    if (!orderItem) {
      return res.status(404).json({
        success: false,
        message: "Order item not found",
      });
    }

    const returnQuantity = Number(quantity);
    const conversionFactor = Number(orderItem.conversionFactor);
    const returnBaseQuantity = returnQuantity * conversionFactor;

    if (
      !Number.isFinite(returnQuantity) ||
      returnQuantity <= 0 ||
      returnBaseQuantity >
        Number(orderItem.fulfilledQuantity) - Number(orderItem.returnedQuantity)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid return quantity",
      });
    }

    const returnRecord = await prisma.orderReturn.create({
      data: {
        orderId: BigInt(orderId),
        orderItemId: BigInt(orderItemId),
        quantity: returnQuantity,
        baseQuantity: returnBaseQuantity,
        reason: typeof reason === "string" && reason.trim() ? reason.trim() : "Customer refused delivery",
        createdBy: BigInt(req.authUser.businessUserId),
      },
    });

    return res.status(201).json({
      success: true,
      message: "Return created successfully",
      data: serializeBigInt(returnRecord),
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
}

export async function getAllOrderReturns(_req: AuthRequest, res: Response) {
  try {
    const returns = await prisma.orderReturn.findMany({
      include: {
        order: {
          select: {
            orderNumber: true,
            customerName: true,
            customerPhone: true,
            orderStatus: true,
          },
        },
        orderItem: {
          select: {
            productName: true,
            sku: true,
            quantity: true,
            unitName: true,
          },
        },
        createdByUser: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      data: serializeBigInt(returns),
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
}


export async function approveOrderReturn(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;

    if (!req.authUser?.businessUserId) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required",
      });
    }

    const returnRecord = await prisma.orderReturn.findUnique({
      where: {
        id: BigInt(id as string),
      },
    });

    if (!returnRecord) {
      return res.status(404).json({
        success: false,
        message: "Return not found",
      });
    }

    if (returnRecord.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Return already processed",
      });
    }

    const updatedReturn = await prisma.orderReturn.update({
      where: {
        id: BigInt(id as string),
      },
      data: {
        status: "approved",
        approvedBy: BigInt(req.authUser.businessUserId),
      },
    });

    return res.status(200).json({
      success: true,
      message: "Return approved successfully",
      data: serializeBigInt(updatedReturn),
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
}


export async function rejectOrderReturn(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;

    if (!req.authUser?.businessUserId) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required",
      });
    }

    const returnRecord = await prisma.orderReturn.findUnique({
      where: {
        id: BigInt(id as string),
      },
    });

    if (!returnRecord) {
      return res.status(404).json({
        success: false,
        message: "Return not found",
      });
    }

    if (returnRecord.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Return already processed",
      });
    }

    const updatedReturn = await prisma.orderReturn.update({
      where: {
        id: BigInt(id as string),
      },
      data: {
        status: "rejected",
        approvedBy: BigInt(req.authUser.businessUserId),
      },
    });

    return res.status(200).json({
      success: true,
      message: "Return rejected successfully",
      data: serializeBigInt(updatedReturn),
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
}


export async function receiveOrderReturn(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;

    const returnRecord = await prisma.orderReturn.findUnique({
      where: {
        id: BigInt(id as string),
      },
    });

    if (!returnRecord) {
      return res.status(404).json({
        success: false,
        message: "Return not found",
      });
    }

    if (returnRecord.status !== "approved") {
      return res.status(400).json({
        success: false,
        message: "Return is not approved",
      });
    }

    const updatedReturn = await prisma.orderReturn.update({
      where: {
        id: BigInt(id as string),
      },
      data: {
        status: "received",
        receivedAt: new Date(),
      },
    });

    return res.status(200).json({
      success: true,
      message: "Return received successfully",
      data: serializeBigInt(updatedReturn),
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
}


export async function completeOrderReturn(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const { restockQuantity } = req.body;

    if (restockQuantity === undefined || Number(restockQuantity) < 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid restock quantity",
      });
    }

    const returnRecord = await prisma.orderReturn.findUnique({
      where: {
        id: BigInt(id as string),
      },
    });

    if (!returnRecord) {
      return res.status(404).json({
        success: false,
        message: "Return not found",
      });
    }

    if (returnRecord.status !== "received") {
      return res.status(400).json({
        success: false,
        message: "Return is not received",
      });
    }

    if (Number(restockQuantity) > Number(returnRecord.baseQuantity)) {
      return res.status(400).json({
        success: false,
        message: "Restock quantity cannot exceed returned quantity",
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const orderItem = await tx.orderItem.findUnique({
        where: {
          id: returnRecord.orderItemId,
        },
      });

      if (!orderItem) {
        throw new Error("Order item not found");
      }

      if (
        Number(orderItem.returnedQuantity) + Number(returnRecord.baseQuantity) >
        Number(orderItem.fulfilledQuantity)
      ) {
        throw new Error("Return quantity exceeds fulfilled quantity");
      }

      if (Number(restockQuantity) > 0) {
        await tx.productVariant.update({
          where: {
            id: orderItem.variantId,
          },
          data: {
            stockQuantity: {
              increment: Number(restockQuantity),
            },
          },
        });
      }

      await tx.orderItem.update({
        where: {
          id: orderItem.id,
        },
        data: {
          returnedQuantity: {
            increment: returnRecord.baseQuantity,
          },
        },
      });

      return await tx.orderReturn.update({
        where: {
          id: returnRecord.id,
        },
        data: {
          status: "completed",
          restockQuantity: Number(restockQuantity),
          restockedAt: Number(restockQuantity) > 0 ? new Date() : null,
        },
      });
    });

    return res.status(200).json({
      success: true,
      message: "Return completed successfully",
      data: serializeBigInt(result),
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
}