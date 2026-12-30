import { Prisma } from "../generated/prisma/client.ts";

type CommissionRuleLike = {
  id: bigint;
  name: string;
  moderatorId: bigint | null;
  categoryId: bigint | null;
  productId: bigint | null;
  variantId: bigint | null;
  commissionUnitId: bigint | null;
  orderSource: string | null;
  commissionType: "fixed" | "percentage";
  calculationBasis: string;
  commissionValue: Prisma.Decimal;
  minOrderAmount: Prisma.Decimal | null;
  maxCommission: Prisma.Decimal | null;
  priority: number;
  effectiveFrom: Date | null;
  effectiveUntil: Date | null;
};

function hasItemScope(rule: CommissionRuleLike) {
  return Boolean(
    rule.categoryId ||
      rule.productId ||
      rule.variantId ||
      rule.commissionUnitId
  );
}

function matchesOrder(
  rule: CommissionRuleLike,
  order: { moderatorId: bigint | null; orderSource: string; grandTotal: Prisma.Decimal },
  now: Date
) {
  if (rule.moderatorId && rule.moderatorId !== order.moderatorId) return false;

  if (
    rule.orderSource &&
    rule.orderSource.trim().toLowerCase() !== order.orderSource.toLowerCase()
  ) {
    return false;
  }

  if (rule.minOrderAmount && order.grandTotal.lt(rule.minOrderAmount)) {
    return false;
  }

  if (rule.effectiveFrom && now < rule.effectiveFrom) return false;
  if (rule.effectiveUntil && now > rule.effectiveUntil) return false;

  return true;
}

function matchesItem(
  rule: CommissionRuleLike,
  item: {
    productId: bigint;
    variantId: bigint;
    sellingUnit: { unitId: bigint };
    product: { categoryId: bigint };
  }
) {
  if (rule.categoryId && rule.categoryId !== item.product.categoryId) return false;
  if (rule.productId && rule.productId !== item.productId) return false;
  if (rule.variantId && rule.variantId !== item.variantId) return false;
  if (rule.commissionUnitId && rule.commissionUnitId !== item.sellingUnit.unitId) {
    return false;
  }

  return true;
}

function ruleSpecificity(rule: CommissionRuleLike) {
  return [
    rule.categoryId,
    rule.productId,
    rule.variantId,
    rule.commissionUnitId,
  ].filter(Boolean).length;
}

function selectRule(rules: CommissionRuleLike[]) {
  return [...rules].sort(
    (a, b) =>
      b.priority - a.priority || ruleSpecificity(b) - ruleSpecificity(a)
  )[0];
}

async function saveCommission(
  tx: Prisma.TransactionClient,
  order: {
    id: bigint;
    moderatorId: bigint | null;
    grandTotal: Prisma.Decimal;
  },
  rule: CommissionRuleLike,
  item: {
    id: bigint;
    quantity: Prisma.Decimal;
    totalPrice: Prisma.Decimal;
    productName: string;
  } | null
) {
  if (!order.moderatorId) return;

  const baseAmount = item ? item.totalPrice : order.grandTotal;
  let commissionAmount =
    rule.commissionType === "fixed"
      ? rule.commissionValue
      : baseAmount.mul(rule.commissionValue).div(100);

  if (rule.maxCommission && commissionAmount.gt(rule.maxCommission)) {
    commissionAmount = rule.maxCommission;
  }

  if (!commissionAmount.gt(0)) return;

  const itemPart = item ? item.id.toString() : "order";
  const idempotencyKey = `delivery:${order.id}:rule:${rule.id}:item:${itemPart}`;

  await tx.commission.upsert({
    where: { idempotencyKey },
    update: {},
    create: {
      moderatorId: order.moderatorId,
      orderId: order.id,
      orderItemId: item?.id ?? null,
      ruleId: rule.id,
      ruleSnapshot: {
        id: rule.id.toString(),
        name: rule.name,
        type: rule.commissionType,
        value: rule.commissionValue.toString(),
        calculationBasis: rule.calculationBasis,
        orderSource: rule.orderSource,
        productName: item?.productName ?? null,
      },
      commissionRate: rule.commissionValue,
      eligibleQuantity: item?.quantity ?? null,
      baseAmount,
      commissionAmount,
      adjustmentAmount: new Prisma.Decimal(0),
      idempotencyKey,
      status: "pending",
    },
  });
}

export async function createCommissionsForDeliveredOrder(
  tx: Prisma.TransactionClient,
  orderId: bigint,
  now = new Date()
) {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    include: {
      orderItemByOrderId: {
        include: {
          product: { select: { categoryId: true } },
          sellingUnit: { select: { unitId: true } },
        },
      },
    },
  });

  if (!order?.moderatorId || order.orderStatus !== "delivered") return;

  const rules = (await tx.commissionRule.findMany({
    where: { status: true },
  })) as CommissionRuleLike[];

  const matchingRules = rules.filter((rule) => matchesOrder(rule, order, now));
  if (matchingRules.length === 0) return;

  const itemRules = matchingRules.filter(hasItemScope);
  const orderRules = matchingRules.filter((rule) => !hasItemScope(rule));

  let itemCommissionCreated = false;

  for (const item of order.orderItemByOrderId) {
    const rule = selectRule(
      itemRules.filter((candidate) => matchesItem(candidate, item))
    );

    if (!rule) continue;

    itemCommissionCreated = true;
    await saveCommission(tx, order, rule, item);
  }

  if (!itemCommissionCreated) {
    const rule = selectRule(orderRules);
    if (rule) await saveCommission(tx, order, rule, null);
  }
}
