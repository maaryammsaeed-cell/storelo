import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { deleteOrder, getOrder, updateOrder } from "@/lib/repo/orders";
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

// PATCH /api/admin/orders/:id  → update an existing order
export async function PATCH(request, ctx) {
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await ctx.params;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const existing = await getOrder(id);
  if (!existing) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const patch = {};

  if (body.orderNumber !== undefined) patch.orderNumber = String(body.orderNumber).trim();
  if (body.itemsCount !== undefined) patch.itemsCount = Number(body.itemsCount);
  if (body.itemsSummary !== undefined) patch.itemsSummary = String(body.itemsSummary);
  if (body.totalAmount !== undefined) patch.totalAmount = Number(body.totalAmount);
  // UI se lowercase / purani values aa sakti hain — canonical banao
  if (body.status !== undefined) patch.status = normalizeOrderStatus(body.status);
  if (body.paymentStatus !== undefined) patch.paymentStatus = normalizePaymentStatus(body.paymentStatus);
  // paymentMethod jaan bujh kar patch nahi hota — woh customer ka checkout choice hai

  // Business validation — form wale rules API par bhi lagayein
  const nextStatus = patch.status ?? existing.status;
  const nextPaymentStatus = patch.paymentStatus ?? existing.paymentStatus;

  const check = validateOrderRecord({
    status: nextStatus,
    paymentStatus: nextPaymentStatus,
    existing,
  });

  if (!check.ok) {
    return NextResponse.json(
      { error: check.errors.join(" ") },
      { status: 400 }
    );
  }

  // customer nested object hai — merge karo, replace nahi
  const name = body.customerName ?? body.customer?.name;
  const email = body.customerEmail ?? body.customer?.email;

  if (name !== undefined || email !== undefined) {
    const finalName = String(name ?? existing.customer?.name ?? "").trim();

    const avatar =
      body.customer?.avatar ??
      (finalName
        ? finalName
            .split(" ")
            .filter(Boolean)
            .map((w) => w[0])
            .join("")
            .slice(0, 2)
            .toUpperCase()
        : existing.customer?.avatar || "CU");

    patch.customer = {
      ...existing.customer,
      name: finalName,
      email: String(email ?? existing.customer?.email ?? "").trim().toLowerCase(),
      avatar,
    };
  }

  try {
    const updated = await updateOrder(id, patch);
    if (!updated) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (error) {
    // Validation / duplicate-key errors ko JSON mein return karo, warna client ko
    // khaali body milegi aur "Unexpected end of JSON input" jaisa error aata hai.
    if (error?.name === "ValidationError") {
      const details = Object.values(error.errors || {})
        .map((e) => e.message)
        .join(" ");
      return NextResponse.json(
        { error: details || "Invalid order data" },
        { status: 400 }
      );
    }
    if (error?.code === 11000) {
      return NextResponse.json(
        { error: "Order number already exists." },
        { status: 409 }
      );
    }
    console.error("Failed to update order:", error);
    return NextResponse.json(
      { error: "Could not update order on the server." },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/orders/:id  → remove an order
export async function DELETE(request, ctx) {
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await ctx.params;

  const removed = await deleteOrder(id);
  if (!removed) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}