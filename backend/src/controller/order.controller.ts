
import type { Request, Response } from "express";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { Prisma } from "../generated/prisma/client.ts";
import prisma from "../lib/prisma.ts";
import { createCommissionsForDeliveredOrder } from "../service/commission.service.ts";
import { createSteadfastShipment } from "../service/steadfast.service.ts";
import {
  getAuthenticatedUser,
  isConfiguredAdmin,
  type AuthRequest,
} from "../middleware/auth.middleware.ts";

const FREE_DELIVERY_MIN_SUBTOTAL = new Prisma.Decimal(2000);
const STANDARD_DELIVERY_CHARGE = new Prisma.Decimal(80);

function getOrderTokenSecret() {
  const secret = process.env.BETTER_AUTH_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("BETTER_AUTH_SECRET is missing");
  }
  return secret;
}

export function createOrderAccessToken(orderId: bigint | string, orderNumber: string) {
  return createHmac("sha256", getOrderTokenSecret())
    .update(`${orderId.toString()}:${orderNumber}`)
    .digest("hex");
}

function isValidOrderAccessToken(
  orderId: bigint | string,
  orderNumber: string,
  token: unknown,
) {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) {
    return false;
  }
  const expected = Buffer.from(createOrderAccessToken(orderId, orderNumber), "hex");
  const actual = Buffer.from(token, "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}


type OrderItemInput = {
  productId: string | number;
  variantId: string | number;
  sellingUnitId: string | number;
  quantity: string | number;
};

type CreateOrderBody = {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress: Record<string, unknown>;
  paymentMethod: string;
  deliveryCharge?: string | number;
  customerNote?: string;
  referralCode?: string;
  items: OrderItemInput[];
};

type UpdateOrderBody = {
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string | null;
  shippingAddress?: Record<string, unknown>;
  customerNote?: string | null;
  paymentMethod?: string;
  orderStatus?: string;
  paymentStatus?: string;
};

type PreparedItem = {
  productId: bigint;
  variantId: bigint;
  sellingUnitId: bigint;
  productName: string;
  sku: string;
  variantSnapshot: Prisma.InputJsonObject;
  unitName: string;
  quantity: Prisma.Decimal;
  conversionFactor: Prisma.Decimal;
  baseQuantity: Prisma.Decimal;
  unitPrice: Prisma.Decimal;
  baseUnitCost: Prisma.Decimal;
  totalPrice: Prisma.Decimal;
  totalCost: Prisma.Decimal;
};



class OrderError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

// ========================================
// HELPERS
// ========================================

function toId(value: unknown, field: string): bigint {
  const id = String(value ?? "");

  if (!/^[1-9]\d*$/.test(id)) {
    throw new OrderError(`${field} সঠিক নয়`);
  }

  return BigInt(id);
}

function toDecimal(
  value: unknown,
  field: string,
): Prisma.Decimal {
  try {
    const decimal = new Prisma.Decimal(String(value));

    if (!decimal.isFinite()) {
      throw new Error();
    }

    return decimal;
  } catch {
    throw new OrderError(`${field} সঠিক নয়`);
  }
}

function serializeData<T>(data: T) {
  return JSON.parse(
    JSON.stringify(data, (_key, value) =>
      typeof value === "bigint" ? value.toString() : value,
    ),
  );
}



export async function createOrder(req: Request, res: Response) {
  try {
    const body = req.body as CreateOrderBody;

    if (!body || typeof body !== "object") {
      throw new OrderError("সঠিক তথ্য প্রদান করুন");
    }
    if (
      !body.customerName?.trim() ||
      !body.customerPhone?.trim() ||
      !body.shippingAddress ||
      typeof body.shippingAddress !== "object" ||
      Array.isArray(body.shippingAddress) ||
      !body.paymentMethod?.trim() ||
      !Array.isArray(body.items) ||
      body.items.length === 0
    ) {
      throw new OrderError(
        "সকল প্রয়োজনীয় তথ্য সঠিকভাবে প্রদান করুন",
      );
    }

    if (body.items.length > 100) {
      throw new OrderError(
        "একটি অর্ডারে সর্বোচ্চ ১০০টি আইটেম দেওয়া যাবে",
      );
    }

    const orderNumber = `VB-${Date.now()}-${randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const loggedInUser = await getAuthenticatedUser(req as AuthRequest).catch(
      () => null,
    );
    const customerId = loggedInUser?.businessUserId
      ? BigInt(loggedInUser.businessUserId)
      : null;

    const result = await prisma.$transaction(async (tx) => {
      let subtotal = new Prisma.Decimal(0);

      const preparedItems: PreparedItem[] = [];

      let moderatorId: bigint | null = null;

      if (body.referralCode?.trim()) {
        const moderator = await tx.user.findFirst({
          where: {
            referralCode: body.referralCode.trim(),
            status: true,
            deletedAt: null,
          },
          select: {
            id: true,
          },
        });

        if (!moderator) {
          throw new OrderError("Referral code সঠিক নয়");
        }

        moderatorId = moderator.id;
      }

      for (const item of body.items) {
        const productId = toId(
          item.productId,
          "Product ID",
        );

        const variantId = toId(
          item.variantId,
          "Variant ID",
        );

        const sellingUnitId = toId(
          item.sellingUnitId,
          "Selling Unit ID",
        );

        const quantity = toDecimal(
          item.quantity,
          "Quantity",
        );

        if (!quantity.isPositive()) {
          throw new OrderError(
            "Quantity অবশ্যই শূন্যের বেশি হতে হবে",
          );
        }

        const sellingUnit =
          await tx.variantSellingUnit.findUnique({
            where: {
              id: sellingUnitId,
            },
            include: {
              variant: {
                include: {
                  product: true,
                  baseUnit: true,
                },
              },
              unit: true,
            },
          });

        if (
          !sellingUnit ||
          !sellingUnit.status ||
          sellingUnit.variantId !== variantId ||
          sellingUnit.variant.productId !== productId
        ) {
          throw new OrderError(
            "Product বা Selling Unit সঠিক নয়",
          );
        }

        const variant = sellingUnit.variant;
        const product = variant.product;

        if (
          !product.status ||
          product.deletedAt ||
          !variant.status ||
          variant.deletedAt
        ) {
          throw new OrderError(
            `${product.name} বর্তমানে পাওয়া যাচ্ছে না`,
          );
        }

        if (
          quantity.lessThan(sellingUnit.minQuantity) ||
          (sellingUnit.maxQuantity &&
            quantity.greaterThan(sellingUnit.maxQuantity))
        ) {
          throw new OrderError(
            `${product.name}: Quantity সীমার বাইরে`,
          );
        }

        if (!sellingUnit.quantityStep.isPositive()) {
          throw new OrderError(
            `${product.name}: Quantity step সঠিক নয়`,
          );
        }

        const remainder = quantity
          .minus(sellingUnit.minQuantity)
          .mod(sellingUnit.quantityStep);

        if (!remainder.isZero()) {
          throw new OrderError(
            `${product.name}: Quantity step সঠিক নয়`,
          );
        }

        const conversionFactor =
          sellingUnit.conversionFactor;

        const baseQuantity = quantity.mul(conversionFactor);

        const unitPrice =
          sellingUnit.salePrice ?? sellingUnit.regularPrice;

        const totalPrice = unitPrice
          .mul(quantity)
          .toDecimalPlaces(2);

        const totalCost = baseQuantity
          .mul(variant.costPrice)
          .toDecimalPlaces(2);

        const reserved = await tx.$executeRaw`
          UPDATE "product_variants"
          SET
            "reserved_quantity" = "reserved_quantity" + ${baseQuantity},
            "updated_at" = NOW()
          WHERE
            "id" = ${variantId}
            AND "status" = TRUE
            AND "deleted_at" IS NULL
            AND ("stock_quantity" - "reserved_quantity") >= ${baseQuantity}
        `;

        if (reserved !== 1) {
          throw new OrderError(
            `${product.name} পর্যাপ্ত স্টকে নেই`,
            409,
          );
        }

        subtotal = subtotal.plus(totalPrice);

        preparedItems.push({
          productId,
          variantId,
          sellingUnitId,
          productName: product.name,
          sku: variant.sku,

          variantSnapshot: {
            id: variant.id.toString(),
            name: variant.name,
            sku: variant.sku,
            baseUnit: variant.baseUnit.name,
            baseUnitSymbol: variant.baseUnit.symbol,
          },

          unitName: sellingUnit.label,
          quantity,
          conversionFactor,
          baseQuantity,
          unitPrice,
          baseUnitCost: variant.costPrice,
          totalPrice,
          totalCost,
        });
      }


      const discount = new Prisma.Decimal(0);
      const taxAmount = new Prisma.Decimal(0);
      const deliveryCharge = subtotal.greaterThanOrEqualTo(FREE_DELIVERY_MIN_SUBTOTAL)
        ? new Prisma.Decimal(0)
        : STANDARD_DELIVERY_CHARGE;

      const grandTotal = subtotal
        .minus(discount)
        .plus(deliveryCharge)
        .plus(taxAmount)
        .toDecimalPlaces(2);


      const order = await tx.order.create({
        data: {
          orderNumber,
          customerId,
          customerName: body.customerName.trim(),
          customerPhone: body.customerPhone.trim(),
          customerEmail: body.customerEmail?.trim() || null,

          shippingAddress:
            body.shippingAddress as Prisma.InputJsonValue,

          moderatorId,
          referralCode: body.referralCode?.trim() || null,

          orderSource: "website",
          subtotal,
          discount,
          deliveryCharge,
          taxAmount,
          grandTotal,

          paymentStatus: "pending",
          orderStatus: "pending",

          customerNote: body.customerNote?.trim() || null,
        },
      });

      // Create Order Items
      for (const item of preparedItems) {
        await tx.orderItem.create({
          data: {
            orderId: order.id,
            productId: item.productId,
            variantId: item.variantId,
            sellingUnitId: item.sellingUnitId,

            productName: item.productName,
            sku: item.sku,
            variantSnapshot: item.variantSnapshot,
            unitName: item.unitName,

            quantity: item.quantity,
            conversionFactor: item.conversionFactor,
            baseQuantity: item.baseQuantity,

            reservedQuantity: item.baseQuantity,
            fulfilledQuantity: 0,

            unitPrice: item.unitPrice,
            baseUnitCost: item.baseUnitCost,

            discount: 0,
            allocatedOrderDiscount: 0,
            taxAmount: 0,

            totalPrice: item.totalPrice,
            totalCost: item.totalCost,
          },
        });
      }

      await tx.payment.create({
        data: {
          orderId: order.id,
          paymentMethod: body.paymentMethod.trim(),
          idempotencyKey: `order:${orderNumber}:payment`,
          type: "payment",
          amount: grandTotal,
          status: "pending",
        },
      });

      await tx.orderHistory.create({
        data: {
          orderId: order.id,
          action: "placed",

          newValues: {
            orderNumber,
            orderStatus: "pending",
            paymentStatus: "pending",
            itemCount: preparedItems.length,
            grandTotal: grandTotal.toFixed(2),
          },

          note: "Customer website থেকে অর্ডার করেছেন",
        },
      });

      return {
        id: order.id.toString(),
        orderNumber: order.orderNumber,
        accessToken: createOrderAccessToken(order.id, order.orderNumber),
        subtotal: subtotal.toFixed(2),
        deliveryCharge: deliveryCharge.toFixed(2),
        grandTotal: grandTotal.toFixed(2),
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
      };
    });

    return res.status(201).json({
      success: true,
      message: "আপনার অর্ডার সফলভাবে গ্রহণ করা হয়েছে",
      data: result,
    });
  } catch (error) {
    if (error instanceof OrderError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Create Order Error:", error);

    return res.status(500).json({
      success: false,
      message: "অর্ডার তৈরি করতে সমস্যা হয়েছে",
    });
  }
}




export async function getAllOrders(
  req: Request,
  res: Response,
) {
  try {
    const requestedPage = Number(req.query.page);
    const requestedLimit = Number(req.query.limit);

    const page =
      Number.isInteger(requestedPage) && requestedPage > 0
        ? requestedPage
        : 1;

    const limit =
      Number.isInteger(requestedLimit) && requestedLimit > 0
        ? Math.min(requestedLimit, 100)
        : 20;

    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = {};

    if (typeof req.query.status === "string") {
      where.orderStatus = req.query.status;
    }

    const [orders, total] = await prisma.$transaction([
      prisma.order.findMany({
        where,
        skip,
        take: limit,

        orderBy: {
          createdAt: "desc",
        },

        include: {
          orderItemByOrderId: true,
          paymentByOrderId: true,
          shipmentByOrderId: true,
          moderator: {
            select: {
              name: true,
            },
          },
        },
      }),

      prisma.order.count({
        where,
      }),
    ]);

    return res.status(200).json({
      success: true,
      message: "অর্ডারগুলো পাওয়া গেছে",

      data: serializeData(orders),

      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get All Orders Error:", error);

    return res.status(500).json({
      success: false,
      message: "অর্ডার লোড করতে সমস্যা হয়েছে",
    });
  }
}

async function fulfillOrderStock(
  tx: Prisma.TransactionClient,
  orderId: bigint,
) {
  const items = await tx.orderItem.findMany({
    where: {
      orderId,
    },
  });

  for (const item of items) {
    const quantity = item.reservedQuantity;

    if (!quantity.isPositive()) {
      continue;
    }

    const updated = await tx.$executeRaw`
      UPDATE "product_variants"
      SET
        "stock_quantity" = "stock_quantity" - ${quantity},
        "reserved_quantity" = "reserved_quantity" - ${quantity},
        "updated_at" = NOW()
      WHERE
        "id" = ${item.variantId}
        AND "stock_quantity" >= ${quantity}
        AND "reserved_quantity" >= ${quantity}
    `;

    if (updated !== 1) {
      throw new OrderError(
        `${item.productName} এর Stock Update করা যায়নি`,
        409,
      );
    }

    await tx.orderItem.update({
      where: {
        id: item.id,
      },
      data: {
        fulfilledQuantity: {
          increment: quantity,
        },
        reservedQuantity: 0,
      },
    });
  }
}

export async function getOrderById(
  req: Request,
  res: Response,
) {
  try {
    const orderId = toId(req.params.id, "Order ID");

    const order = await prisma.order.findUnique({
      where: {
        id: orderId,
      },

      include: {
        orderItemByOrderId: {
          include: {
            product: true,

            variant: {
              include: {
                baseUnit: true,
              },
            },

            sellingUnit: {
              include: {
                unit: true,
              },
            },
          },
        },

        paymentByOrderId: true,
        shipmentByOrderId: true,

        orderHistoryByOrderId: {
          orderBy: {
            createdAt: "desc",
          },
        },

        orderReturnByOrderId: true,
      },
    });

    if (!order) {
      throw new OrderError("অর্ডার পাওয়া যায়নি", 404);
    }

    const hasValidToken = isValidOrderAccessToken(
      order.id,
      order.orderNumber,
      req.query.token,
    );

    if (!hasValidToken) {
      const user = await getAuthenticatedUser(req as AuthRequest);
      if (!user || !isConfiguredAdmin(user.email)) {
        return res.status(401).json({
          success: false,
          message: "এই অর্ডার দেখার অনুমতি নেই",
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: "অর্ডারের তথ্য পাওয়া গেছে",
      data: serializeData(order),
    });
  } catch (error) {
    if (error instanceof OrderError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Get Order Error:", error);

    return res.status(500).json({
      success: false,
      message: "অর্ডার লোড করতে সমস্যা হয়েছে",
    });
  }
}



export async function updateOrder(
  req: Request,
  res: Response,
) {
  try {
    const orderId = toId(req.params.id, "Order ID");

    const body = req.body as UpdateOrderBody;

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new OrderError("সঠিক তথ্য প্রদান করুন");
    }
    let shouldBookSteadfast = false;
    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: {
          id: orderId,
        },
      });

      if (!order) {
        throw new OrderError("অর্ডার পাওয়া যায়নি", 404);
      }
      if (
        body.orderStatus === "confirmed" &&
        order.orderStatus !== "confirmed"
      ) {
        shouldBookSteadfast = true;
      }
      const isStatusUpdate =
        body.orderStatus !== undefined || body.paymentStatus !== undefined;

      if (order.orderStatus !== "pending" && !isStatusUpdate) {
        throw new OrderError(
          "শুধুমাত্র Pending Order Update করা যাবে",
          409,
        );
      }

      const updateData: Prisma.OrderUpdateInput = {};

      const oldValues: Record<string, unknown> = {};
      const newValues: Record<string, unknown> = {};

      // Customer Name
      if (body.customerName !== undefined) {
        if (
          typeof body.customerName !== "string" ||
          !body.customerName.trim()
        ) {
          throw new OrderError("Customer Name সঠিক নয়");
        }

        updateData.customerName = body.customerName.trim();

        oldValues.customerName = order.customerName;
        newValues.customerName = body.customerName.trim();
      }

      if (body.customerPhone !== undefined) {
        if (
          typeof body.customerPhone !== "string" ||
          !body.customerPhone.trim()
        ) {
          throw new OrderError("Customer Phone সঠিক নয়");
        }

        updateData.customerPhone = body.customerPhone.trim();

        oldValues.customerPhone = order.customerPhone;
        newValues.customerPhone = body.customerPhone.trim();
      }


      if (body.customerEmail !== undefined) {
        if (
          body.customerEmail !== null &&
          typeof body.customerEmail !== "string"
        ) {
          throw new OrderError("Customer Email সঠিক নয়");
        }

        const email = body.customerEmail?.trim() || null;

        updateData.customerEmail = email;

        oldValues.customerEmail = order.customerEmail;
        newValues.customerEmail = email;
      }

      // Shipping Address
      if (body.shippingAddress !== undefined) {
        if (
          !body.shippingAddress ||
          typeof body.shippingAddress !== "object" ||
          Array.isArray(body.shippingAddress)
        ) {
          throw new OrderError("Shipping Address সঠিক নয়");
        }

        updateData.shippingAddress =
          body.shippingAddress as Prisma.InputJsonValue;

        oldValues.shippingAddress = order.shippingAddress;
        newValues.shippingAddress = body.shippingAddress;
      }

      // Customer Note
      if (body.customerNote !== undefined) {
        if (
          body.customerNote !== null &&
          typeof body.customerNote !== "string"
        ) {
          throw new OrderError("Customer Note সঠিক নয়");
        }

        const note = body.customerNote?.trim() || null;

        updateData.customerNote = note;

        oldValues.customerNote = order.customerNote;
        newValues.customerNote = note;
      }

      // Payment Method
      if (body.paymentMethod !== undefined) {
        if (
          typeof body.paymentMethod !== "string" ||
          !body.paymentMethod.trim()
        ) {
          throw new OrderError("Payment Method সঠিক নয়");
        }

        const pendingPayment = await tx.payment.findFirst({
          where: {
            orderId,
            type: "payment",
            status: "pending",
          },
        });

        if (!pendingPayment) {
          throw new OrderError(
            "Pending Payment পাওয়া যায়নি",
            409,
          );
        }

        oldValues.paymentMethod = pendingPayment.paymentMethod;
        newValues.paymentMethod = body.paymentMethod.trim();

        await tx.payment.update({
          where: {
            id: pendingPayment.id,
          },
          data: {
            paymentMethod: body.paymentMethod.trim(),
          },
        });
      }

      // Order and payment status
      if (body.orderStatus !== undefined) {
        const allowedOrderStatuses = [
          "pending",
          "confirmed",
          "processing",
          "shipped",
          "delivered",
          "cancelled",
          "returned",
        ];

        if (!allowedOrderStatuses.includes(body.orderStatus)) {
          throw new OrderError("Order Status সঠিক নয়");
        }

        updateData.orderStatus = body.orderStatus;
        oldValues.orderStatus = order.orderStatus;
        newValues.orderStatus = body.orderStatus;

        if (body.orderStatus === "confirmed" && order.orderStatus !== "confirmed") {
          updateData.confirmedAt = new Date();
        }

        if (body.orderStatus === "delivered") {
          updateData.deliveredAt = new Date();
        }

        if (body.orderStatus === "cancelled") {
          updateData.cancelledAt = new Date();
        }
      }

      if (body.paymentStatus !== undefined) {
        const allowedPaymentStatuses = [
          "pending",
          "paid",
          "partially_paid",
          "failed",
          "refunded",
          "cancelled",
        ];

        if (!allowedPaymentStatuses.includes(body.paymentStatus)) {
          throw new OrderError("Payment Status সঠিক নয়");
        }

        updateData.paymentStatus = body.paymentStatus;
        oldValues.paymentStatus = order.paymentStatus;
        newValues.paymentStatus = body.paymentStatus;

        await tx.payment.updateMany({
          where: {
            orderId,
            type: "payment",
          },
          data: {
            status: body.paymentStatus,
            paidAt: body.paymentStatus === "paid" ? new Date() : null,
          },
        });
      }

      if (Object.keys(newValues).length === 0) {
        throw new OrderError(
          "Update করার জন্য কোনো তথ্য দেওয়া হয়নি",
        );
      }

      // Update Order
      const updatedOrder = await tx.order.update({
        where: {
          id: orderId,
        },
        data: updateData,
      });

      if (
        body.orderStatus === "delivered" &&
        order.orderStatus !== "delivered"
      ) {
        // Update Stock
        await fulfillOrderStock(tx, orderId);

        // Create Commission
        await createCommissionsForDeliveredOrder(tx, orderId);
      }


      await tx.orderHistory.create({
        data: {
          orderId,
          action: "updated",

          oldValues: oldValues as Prisma.InputJsonObject,
          newValues: newValues as Prisma.InputJsonObject,

          note: "Order Information Update করা হয়েছে",
        },
      });

      return updatedOrder;
    });

    let shipmentBooking = null;

    if (shouldBookSteadfast) {
      try {
        shipmentBooking = await createSteadfastShipment(orderId);
      } catch (error) {
        console.error("Steadfast Error:", error);

        shipmentBooking = {
          success: false,
          message: "Steadfast Booking করা যায়নি",
        };
      }
    }

    return res.status(200).json({
      success: true,
      message: "অর্ডারের তথ্য সফলভাবে Update হয়েছে",
      data: serializeData(result),
      shipmentBooking,
    });
  } catch (error) {
    if (error instanceof OrderError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Update Order Error:", error);

    return res.status(500).json({
      success: false,
      message: "অর্ডার Update করতে সমস্যা হয়েছে",
    });
  }
}

export async function deleteOrder(
  req: Request,
  res: Response,
) {
  try {
    const orderId = toId(req.params.id, "Order ID");

    const result = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: {
          id: orderId,
        },

        include: {
          orderItemByOrderId: true,
        },
      });

      if (!order) {
        throw new OrderError("অর্ডার পাওয়া যায়নি", 404);
      }

      if (order.orderStatus !== "pending") {
        throw new OrderError(
          "শুধুমাত্র Pending Order Cancel করা যাবে",
          409,
        );
      }

      if (order.paymentStatus === "paid") {
        throw new OrderError(
          "এই অর্ডারের Payment সম্পন্ন হয়েছে। Refund Process ছাড়া Cancel করা যাবে না",
          409,
        );
      }

      const cancelled = await tx.order.updateMany({
        where: {
          id: orderId,
          orderStatus: "pending",
        },

        data: {
          orderStatus: "cancelled",
          paymentStatus: "cancelled",
          cancelledAt: new Date(),
        },
      });

      if (cancelled.count !== 1) {
        throw new OrderError(
          "অর্ডারটি ইতোমধ্যে পরিবর্তন করা হয়েছে",
          409,
        );
      }

      // Release Reserved Stock
      for (const item of order.orderItemByOrderId) {
        const reservedQuantity = item.reservedQuantity;

        if (!reservedQuantity.isPositive()) {
          continue;
        }

        const released = await tx.$executeRaw`
          UPDATE "product_variants"
          SET
            "reserved_quantity" = "reserved_quantity" - ${reservedQuantity},
            "updated_at" = NOW()
          WHERE
            "id" = ${item.variantId}
            AND "reserved_quantity" >= ${reservedQuantity}
        `;

        if (released !== 1) {
          throw new OrderError(
            `${item.productName} এর Reserved Stock Release করা যায়নি`,
            409,
          );
        }

        // Update Order Item
        await tx.orderItem.update({
          where: {
            id: item.id,
          },

          data: {
            reservedQuantity: 0,
          },
        });
      }

      // Cancel Pending Payments
      await tx.payment.updateMany({
        where: {
          orderId,
          status: "pending",
        },

        data: {
          status: "cancelled",
        },
      });

      // Order History
      await tx.orderHistory.create({
        data: {
          orderId,
          action: "cancelled",

          oldValues: {
            orderStatus: "pending",
            paymentStatus: order.paymentStatus,
          },

          newValues: {
            orderStatus: "cancelled",
            paymentStatus: "cancelled",
            releasedItems: order.orderItemByOrderId.length,
          },

          note:
            "Pending Order Cancel করা হয়েছে এবং Reserved Stock Release করা হয়েছে",
        },
      });

      return {
        id: order.id.toString(),
        orderNumber: order.orderNumber,
        orderStatus: "cancelled",
        paymentStatus: "cancelled",
        releasedItems: order.orderItemByOrderId.length,
      };
    });

    return res.status(200).json({
      success: true,
      message: "অর্ডার সফলভাবে Cancel করা হয়েছে",
      data: result,
    });
  } catch (error) {
    if (error instanceof OrderError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Cancel Order Error:", error);

    return res.status(500).json({
      success: false,
      message: "অর্ডার Cancel করতে সমস্যা হয়েছে",
    });
  }
}

export async function getModeratorSummary(req: AuthRequest, res: Response) {
  try {
    if (!req.authUser?.businessUserId) {
      return res.status(401).json({
        success: false,
        message: "Authentication is required",
      });
    }

    const userId = BigInt(req.authUser.businessUserId);
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatar: true,
        address: true,
        referralCode: true,
        status: true,
        createdAt: true,
        userRoleByUserId: {
          include: {
            role: true,
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User profile not found",
      });
    }

    const staffRoles = ["Moderator", "Group Leader", "Manager", "ADMIN"];
    const hasStaffAccess = user.userRoleByUserId.some((item) =>
      staffRoles.includes(item.role.name),
    );

    if (!hasStaffAccess) {
      return res.status(403).json({
        success: false,
        message: "Moderator access required",
      });
    }

    const [orders, commissions] = await Promise.all([
      prisma.order.findMany({
        where: user.referralCode
          ? {
              OR: [
                { moderatorId: user.id },
                { referralCode: user.referralCode },
              ],
            }
          : { moderatorId: user.id },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          orderNumber: true,
          customerName: true,
          customerPhone: true,
          grandTotal: true,
          orderStatus: true,
          paymentStatus: true,
          createdAt: true,
          referralCode: true,
        },
      }),
      prisma.commission.findMany({
        where: { moderatorId: user.id },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          orderId: true,
          commissionAmount: true,
          adjustmentAmount: true,
          status: true,
          createdAt: true,
          order: {
            select: { orderNumber: true },
          },
        },
      }),
    ]);

    return res.status(200).json({
      success: true,
      data: serializeData({
        member: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          avatar: user.avatar,
          address: user.address,
          referralCode: user.referralCode,
          status: user.status ? "active" : "inactive",
          createdAt: user.createdAt,
        },
        orders,
        commissions: commissions.map((c) => ({
          id: c.id,
          orderId: c.orderId,
          orderNumber: c.order?.orderNumber,
          commissionAmount: c.commissionAmount,
          adjustmentAmount: c.adjustmentAmount,
          status: c.status,
          createdAt: c.createdAt,
        })),
      }),
    });
  } catch (error) {
    console.error("Moderator summary error:", error);
    return res.status(500).json({
      success: false,
      message: "Moderator profile load failed",
    });
  }
}
