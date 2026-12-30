type OrdersResponse = {
  data?: unknown;
  orders?: unknown;
  pagination?: {
    totalPages?: number;
  };
  message?: string;
};

function getOrders(response: OrdersResponse) {
  if (Array.isArray(response.data)) return response.data;
  if (Array.isArray(response.orders)) return response.orders;
  if (
    response.data &&
    typeof response.data === "object" &&
    Array.isArray((response.data as { orders?: unknown }).orders)
  ) {
    return (response.data as { orders: unknown[] }).orders;
  }

  return [];
}

type PaymentLike = {
  amount?: string | number | null;
  status?: string | null;
  type?: string | null;
};

type OrderPaymentLike = {
  paymentStatus?: string | null;
  grandTotal?: string | number | null;
  paymentByOrderId?: PaymentLike[];
  payments?: PaymentLike[];
};

export function getOrderPaidAmount(order: OrderPaymentLike) {
  if (order.paymentStatus === "paid") {
    return Number(order.grandTotal || 0);
  }

  const payments = order.paymentByOrderId || order.payments || [];

  return payments.reduce((total, payment) => {
    if (payment.type !== "payment" || payment.status !== "paid") {
      return total;
    }

    const amount = Number(payment.amount || 0);
    return Number.isFinite(amount) ? total + amount : total;
  }, 0);
}

export async function fetchAllDashboardOrders<T = unknown>(apiUrl: string) {
  const pageSize = 100;
  const orders: unknown[] = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const response = await fetch(
      `${apiUrl}/orders?page=${page}&limit=${pageSize}`,
      { cache: "no-store", credentials: "include" }
    );
    const result = (await response.json()) as OrdersResponse;

    if (!response.ok) {
      throw new Error(result.message || "Orders load failed.");
    }

    orders.push(...getOrders(result));
    totalPages = Math.max(1, Number(result.pagination?.totalPages || 1));
    page += 1;
  }

  return orders as T[];
}
