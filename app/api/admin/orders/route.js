import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { createOrder, listOrders } from "@/lib/repo/orders";
import {
  normalizeOrderStatus,
  normalizePaymentStatus,
  validateOrderRecord,
} from "@/lib/orderStatus";

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_token")?.value;
  return token ? await verifyToken(token) : null;
}

// GET /api/admin/orders  → read all orders
export async function GET() {
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orders = await listOrders();
  return NextResponse.json(orders);
}

// POST /api/admin/orders  → create a new order
export async function POST(request) {
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const customerName = String(body.customerName || body.customer?.name || "").trim();
  const customerEmail = String(body.customerEmail || body.customer?.email || "").trim().toLowerCase();
  const itemsSummary = String(body.itemsSummary || "").trim();

  if (!customerName || !customerEmail) {
    return NextResponse.json(
      { error: "Customer name and email are required" },
      { status: 400 }
    );
  }

  const avatar =
    customerName
      .split(" ")
      .filter(Boolean)
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "CU";

  // Naye order ka status + payment combination bhi valid hona chahiye
  const nextStatus = normalizeOrderStatus(body.status);
  const nextPaymentStatus = normalizePaymentStatus(body.paymentStatus);

  const check = validateOrderRecord({
    status: nextStatus,
    paymentStatus: nextPaymentStatus,
  });

  if (!check.ok) {
    return NextResponse.json(
      { error: check.errors.join(" ") },
      { status: 400 }
    );
  }

  try {
    const newOrder = await createOrder({
      // checkoutKey unique index hai — admin order ke liye bhi zaroori
      checkoutKey: "admin_" + crypto.randomUUID(),
      orderNumber:
        body.orderNumber || `ORD-${Date.now().toString().slice(-6)}`,
      date: body.date || new Date(),
      customer: {
        name: customerName,
        email: customerEmail,
        avatar,
      },
      itemsCount: Number(body.itemsCount || 1),
      itemsSummary: itemsSummary || "Standard Store Item",
      totalAmount: Number(body.totalAmount || 0),
      status: nextStatus,
      // Admin manually order banata hai to customer ka koi checkout method nahi hota
      paymentMethod: "Cash on Delivery",
      paymentStatus: nextPaymentStatus,
      items: [],
    });

    return NextResponse.json(newOrder, { status: 201 });
  } catch (error) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { error: "Order number already exists. Please try again." },
        { status: 409 }
      );
    }
    if (error?.name === "ValidationError") {
      const details = Object.values(error.errors || {})
        .map((e) => e.message)
        .join(" ");
      return NextResponse.json(
        { error: details || "Invalid order data" },
        { status: 400 }
      );
    }
    console.error("Failed to create order:", error);
    return NextResponse.json(
      { error: "Could not create order on the server." },
      { status: 500 }
    );
  }
}