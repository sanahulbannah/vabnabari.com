/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Package,
  Truck,
  MapPin,
  Phone,
  User,
  CreditCard,
  ArrowRight,
  ShoppingBag,
  Clock,
  Copy,
  AlertCircle,
} from "lucide-react";

type OrderItem = {
  id?: number | string;
  productId?: number | string;
  name?: string;
  productName?: string;
  image?: string;
  quantity: number | string;
  price?: number | string;
  unitPrice?: number | string;
  subtotal?: number | string;
  totalPrice?: number | string;
  variantName?: string;
  sku?: string;
  unitName?: string;
};

type Order = {
  id: number | string;
  orderNumber?: string;

  customer?: {
    name?: string;
    phone?: string;
    address?: string;
    district?: string;
    [key: string]: any;
  };

  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;

  shippingAddress?:
    | {
        division?: string;
        district?: string;
        upazila?: string;
        address?: string;
        [key: string]: any;
      }
    | string;

  items?: OrderItem[];
  orderItemByOrderId?: OrderItem[];

  payment?:
    | string
    | {
        paymentMethod?: string;
        method?: string;
        status?: string;
      };

  paymentByOrderId?: {
    paymentMethod?: string;
    method?: string;
    status?: string;
  }[];

  delivery?: number | string;
  deliveryCharge?: number | string;
  subtotal?: number | string;
  total?: number | string;
  grandTotal?: number | string;

  createdAt?: string;
  status?: string;
  orderStatus?: string;
};

const money = (amount: number | string | undefined) =>
  `৳${Number(amount || 0).toLocaleString("en-BD")}`;

function OrderConfirmContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const orderId = params.id;
  const accessToken = searchParams.get("token");

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const fetchOrder = useCallback(async () => {
    if (!orderId) return;

    try {
      setLoading(true);
      setError("");

      const query = accessToken
        ? `?token=${encodeURIComponent(accessToken)}`
        : "";
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "https://api.vabnabari.com/api"}/orders/${orderId}${query}`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          cache: "no-store",
        },
      );

      const result = await res.json();

      if (!res.ok || result.success === false) {
        throw new Error(result.message || "অর্ডারের তথ্য পাওয়া যায়নি");
      }

      const data = result.data;

      if (!data) {
        throw new Error("অর্ডারের তথ্য পাওয়া যায়নি");
      }

      setOrder(data);
    } catch (err) {
      console.error("Order fetch error:", err);

      setError(
        err instanceof Error ? err.message : "অর্ডারের তথ্য লোড করা যায়নি",
      );

      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [orderId, accessToken]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  async function copyOrderId() {
    try {
      await navigator.clipboard.writeText(
        String(order?.orderNumber || order?.id || ""),
      );

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      setError("কপি করা যায়নি");
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-bg">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">অর্ডারের তথ্য লোড হচ্ছে...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-bg px-4">
        <div className="bg-white rounded-2xl p-8 text-center max-w-md w-full shadow-sm">
          <AlertCircle size={48} className="text-primary mx-auto mb-4" />

          <h2 className="text-xl font-bold text-secondary">
            অর্ডার পাওয়া যায়নি
          </h2>

          <p className="text-gray-500 mt-2">
            {error || "আপনার অর্ডারের তথ্য খুঁজে পাওয়া যাচ্ছে না।"}
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
            <button
              onClick={fetchOrder}
              className="bg-primary text-white px-6 py-3 rounded-xl"
            >
              আবার চেষ্টা করুন
            </button>

            <Link
              href="/"
              className="bg-gray-100 text-secondary px-6 py-3 rounded-xl"
            >
              হোম পেজ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Backend এবং Frontend দুই ধরনের Response সাপোর্ট
  const items = order.orderItemByOrderId || order.items || [];

  const customerName = order.customerName || order.customer?.name || "Customer";

  const customerPhone = order.customerPhone || order.customer?.phone || "";

  const shipping =
    typeof order.shippingAddress === "string"
      ? { address: order.shippingAddress }
      : order.shippingAddress || {};

  const customerAddress = [
    shipping.division,
    shipping.district,
    shipping.upazila,
    shipping.address || order.customer?.address,
  ]
    .filter(Boolean)
    .join(", ");

  const paymentInfo = order.paymentByOrderId?.[0];

  const paymentMethod =
    typeof order.payment === "string"
      ? order.payment
      : order.payment?.paymentMethod ||
        order.payment?.method ||
        paymentInfo?.paymentMethod ||
        paymentInfo?.method ||
        "তথ্য পাওয়া যায়নি";

  const subtotal =
    Number(order.subtotal) ||
    items.reduce(
      (sum, item) =>
        sum +
        Number(
          item.totalPrice ??
            item.subtotal ??
            Number(item.unitPrice ?? item.price ?? 0) * Number(item.quantity),
        ),
      0,
    );

  const delivery = Number(order.deliveryCharge ?? order.delivery ?? 0);

  const total = Number(order.grandTotal ?? order.total ?? subtotal + delivery);

  const status = order.status || order.orderStatus || "Pending";

  const orderNumber = order.orderNumber || order.id;

  return (
    <main className="min-h-screen bg-light-bg py-10 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Success Section */}
        <div className="text-center mb-8 animate-fade-up">
          <div className="relative inline-flex items-center justify-center mb-5">
            <div className="absolute w-24 h-24 bg-primary/10 rounded-full animate-ping opacity-40" />

            <div className="relative w-20 h-20 bg-primary rounded-full flex items-center justify-center shadow-lg shadow-primary/20">
              <CheckCircle2 size={42} className="text-white" />
            </div>
          </div>

          <h1 className="text-3xl md:text-4xl font-bold text-secondary">
            অর্ডার সফল হয়েছে!
          </h1>

          <p className="text-gray-500 mt-3">
            আপনার অর্ডারটি আমরা পেয়েছি। খুব শীঘ্রই আপনার সাথে যোগাযোগ করা হবে।
          </p>
        </div>

        {/* Order ID */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 md:p-6 mb-5 shadow-sm">
          <div className="flex flex-col sm:flex-row justify-between gap-4">
            <div>
              <p className="text-sm text-gray-400 mb-1">আপনার অর্ডার নম্বর</p>

              <h2 className="text-xl font-bold text-primary">#{orderNumber}</h2>

              {order.createdAt && (
                <p className="text-xs text-gray-400 mt-2">
                  {new Date(order.createdAt).toLocaleString("bn-BD")}
                </p>
              )}
            </div>

            <button
              onClick={copyOrderId}
              className="flex items-center gap-2 text-sm text-primary bg-light-bg px-4 py-2 rounded-lg hover:bg-primary hover:text-white transition"
            >
              {copied ? <CheckCircle2 size={16} /> : <Copy size={16} />}

              {copied ? "কপি হয়েছে" : "অর্ডার নম্বর কপি"}
            </button>
          </div>

          <div className="border-t border-dashed border-gray-200 mt-5 pt-5 grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-light-bg flex items-center justify-center text-primary">
                <Clock size={19} />
              </div>

              <div>
                <p className="text-xs text-gray-400">অর্ডার স্ট্যাটাস</p>

                <p className="text-sm font-semibold text-secondary">{status}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-light-bg flex items-center justify-center text-primary">
                <Truck size={19} />
              </div>

              <div>
                <p className="text-xs text-gray-400">ডেলিভারি</p>

                <p className="text-sm font-semibold text-secondary">
                  ডেলিভারির অপেক্ষায়
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Information */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 md:p-6 mb-5 shadow-sm">
          <h3 className="font-bold text-lg text-secondary flex items-center gap-2 mb-5">
            <User size={20} className="text-primary" />
            ডেলিভারি তথ্য
          </h3>

          <div className="grid sm:grid-cols-2 gap-5">
            <div className="flex items-start gap-3">
              <User size={18} className="text-primary mt-1" />

              <div>
                <p className="text-xs text-gray-400">নাম</p>

                <p className="text-sm font-semibold text-secondary">
                  {customerName}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone size={18} className="text-primary mt-1" />

              <div>
                <p className="text-xs text-gray-400">মোবাইল নম্বর</p>

                <p className="text-sm font-semibold text-secondary">
                  {customerPhone || "তথ্য পাওয়া যায়নি"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 sm:col-span-2">
              <MapPin size={18} className="text-primary mt-1" />

              <div>
                <p className="text-xs text-gray-400">ঠিকানা</p>

                <p className="text-sm font-semibold text-secondary">
                  {customerAddress || "তথ্য পাওয়া যায়নি"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Product Items */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 md:p-6 mb-5 shadow-sm">
          <h3 className="font-bold text-lg text-secondary flex items-center gap-2 mb-5">
            <ShoppingBag size={20} className="text-primary" />
            অর্ডারের পণ্য ({items.length})
          </h3>

          <div className="space-y-4">
            {items.map((item, index) => {
              const quantity = Number(item.quantity || 0);
              const price = Number(item.unitPrice ?? item.price ?? 0);

              const itemTotal = Number(
                item.totalPrice ?? item.subtotal ?? price * quantity,
              );

              const productName =
                item.productName ||
                item.name ||
                `পণ্য #${item.productId || ""}`;

              return (
                <div
                  key={item.id || index}
                  className="flex items-center gap-4 border-b border-gray-100 last:border-0 pb-4 last:pb-0"
                >
                  <div className="w-16 h-16 rounded-xl bg-light-bg overflow-hidden shrink-0 flex items-center justify-center">
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.image}
                        alt={productName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package size={25} className="text-gray-300" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-secondary text-sm truncate">
                      {productName}
                    </h4>

                    {item.variantName && (
                      <p className="text-xs text-gray-400 mt-1">
                        ভ্যারিয়েন্ট: {item.variantName}
                      </p>
                    )}

                    {item.unitName && (
                      <p className="text-xs text-gray-400 mt-1">
                        বিক্রির একক: {item.unitName}
                      </p>
                    )}

                    <p className="text-xs text-gray-400 mt-1">
                      {money(price)} × {quantity}
                    </p>
                  </div>

                  <p className="font-bold text-primary text-sm whitespace-nowrap">
                    {money(itemTotal)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Payment Summary */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 md:p-6 mb-6 shadow-sm">
          <h3 className="font-bold text-lg text-secondary flex items-center gap-2 mb-5">
            <CreditCard size={20} className="text-primary" />
            পেমেন্ট ও মূল্য বিবরণী
          </h3>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between text-gray-500">
              <span>পণ্যের মূল্য</span>
              <span>{money(subtotal)}</span>
            </div>

            <div className="flex justify-between text-gray-500">
              <span>ডেলিভারি চার্জ</span>
              <span>{delivery === 0 ? "ফ্রি" : money(delivery)}</span>
            </div>

            <div className="border-t border-dashed border-gray-200 pt-4 flex justify-between items-center">
              <span className="font-bold text-secondary">সর্বমোট</span>

              <span className="text-2xl font-bold text-primary">
                {money(total)}
              </span>
            </div>

            <div className="flex justify-between bg-light-bg rounded-xl p-3 mt-4 gap-3">
              <span className="text-gray-500">পেমেন্ট পদ্ধতি</span>

              <span className="font-semibold text-secondary text-right">
                {paymentMethod}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Buttons */}
        <div className="grid sm:grid-cols-2 gap-3">
          <Link
            href="/"
            className="flex items-center justify-center gap-2 bg-primary text-white py-3.5 rounded-xl font-semibold hover:bg-primary/90 transition shadow-lg shadow-primary/10"
          >
            <ShoppingBag size={18} />
            কেনাকাটা চালিয়ে যান
          </Link>

          <Link
            href="/shop"
            className="flex items-center justify-center gap-2 bg-white border border-gray-200 text-secondary py-3.5 rounded-xl font-semibold hover:border-primary hover:text-primary transition"
          >
            আরও পণ্য দেখুন
            <ArrowRight size={18} />
          </Link>
        </div>

        <p className="text-center text-xs text-gray-400 mt-8">
          Vabna Bari-তে কেনাকাটা করার জন্য ধন্যবাদ ❤️
        </p>
      </div>
    </main>
  );
}

export default function OrderConfirmPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-light-bg">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-500">অর্ডারের তথ্য লোড হচ্ছে...</p>
          </div>
        </div>
      }
    >
      <OrderConfirmContent />
    </Suspense>
  );
}
