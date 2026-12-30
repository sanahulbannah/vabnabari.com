import prisma from "../lib/prisma.ts";

function getAddress(address: unknown): string {
    if (!address || typeof address !== "object") {
        throw new Error("Shipping Address পাওয়া যায়নি");
    }

    const data = address as Record<string, unknown>;

    const fields = [
        "address",
        "fullAddress",
        "house",
        "road",
        "area",
        "upazila",
        "thana",
        "district",
        "city",
        "division",
        "postalCode",
        "zipCode",
        "landmark",
    ];

    const parts = fields
        .map((key) => data[key])
        .filter(
            (value): value is string | number =>
                typeof value === "string" || typeof value === "number",
        )
        .map(String)
        .filter(Boolean);

    if (parts.length === 0) {
        throw new Error("Shipping Address সঠিক নয়");
    }

    return parts.join(", ").slice(0, 250);
}


export async function createSteadfastShipment(orderId: bigint) {

    const order = await prisma.order.findUnique({
        where: {
            id: orderId
        },
        include: {
            paymentByOrderId: true,
            orderItemByOrderId: true,
            shipmentByOrderId: true,
        }
    })
    if (!order) {
        throw new Error("Order পাওয়া যায়নি");
    }
    if (order.shipmentByOrderId?.consignmentId) {
        return {
            success: true,
            message: "Steadfast Booking ইতোমধ্যে হয়েছে",
        };
    }
    const apiKey = process.env.STEADFAST_API_KEY;
    const secretKey = process.env.STEADFAST_SECRET_KEY;
    const baseUrl = process.env.STEADFAST_BASE_URL || "https://portal.packzy.com/api/v1";

    if (!apiKey || !secretKey) {
        throw new Error("Steadfast API Credentials পাওয়া যায়নি");
    }
    const address = getAddress(order.shippingAddress);

    const paidAmount = order.paymentByOrderId.filter((payment) =>
        payment.type === "payment" && payment.status === "paid")
        .reduce((total, payment) => total + Number(payment.amount), 0)

    const codAmount = Math.max(0, Number(order.grandTotal) - paidAmount,)

    const itemDescription = order.orderItemByOrderId.map((item) => `${item.productName} (${item.quantity.toString()} ${item.unitName})`,).join().slice(0, 200)

    await prisma.shipment.upsert({
        where: { orderId },
        create: {
            orderId,
            courierName: "steadfast",
            deliveryCharge: order.deliveryCharge,
            codAmount,
            status: "pending"
        },
        update: {
            status: "pending",
            codAmount
        }
    })

    try {
        const response = await fetch(`${baseUrl}/create_order`, {
            method: "POST",
            headers: {
                "Api-Key": apiKey,
                "Secret-Key": secretKey,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                invoice: order.orderNumber,
                recipient_name: order.customerName,
                recipient_phone: order.customerPhone,
                recipient_email: order.customerEmail || undefined,
                recipient_address: address,
                cod_amount: codAmount,
                note: order.customerNote || undefined,
                item_description: itemDescription,
            })
        })
        const result = await response.json();
        const consignment = result?.consignment;

        if (
            !response.ok ||
            !consignment?.consignment_id ||
            !consignment?.tracking_code
        ) {
            throw new Error(
                result?.message || "Steadfast Booking সফল হয়নি",
            );
        }
        await prisma.shipment.update({
            where: { orderId },
            data: {
                consignmentId: String(consignment.consignment_id),
                trackingNumber: String(consignment.tracking_code),
                status: consignment.status || "in_review",
            },
        })
        return {
            success: true,
            message: "Steadfast Booking সফল হয়েছে",
        };
    } catch (error) {
        await prisma.shipment.update({
            where: { orderId },
            data: {
                status: "failed",
            },
        });

        console.error("Steadfast Booking Error:", error);

        return {
            success: false,
            message:
                error instanceof Error
                    ? error.message
                    : "Steadfast Booking ব্যর্থ হয়েছে",
        };

    }
}