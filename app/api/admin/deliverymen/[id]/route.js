import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import {
  deleteDeliveryman,
  getDeliveryman,
  updateDeliveryman,
} from "@/lib/repo/deliverymen";

const IDENTITY_TYPES = ["Passport", "CNIC", "Driving License"];
const STATUSES = ["Active", "Inactive"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_token")?.value;
  return token ? await verifyToken(token) : null;
}

// GET /api/admin/deliverymen/:id → single delivery man
export async function GET(_request, ctx) {
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await ctx.params;
  const deliveryman = await getDeliveryman(id);
  if (!deliveryman) {
    return NextResponse.json({ error: "Delivery man not found." }, { status: 404 });
  }

  return NextResponse.json(deliveryman);
}

// PATCH /api/admin/deliverymen/:id → update provided fields only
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
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const patch = {};

  if (body?.firstName !== undefined) {
    const firstName = String(body.firstName).trim();
    if (!firstName) {
      return NextResponse.json(
        { error: "First name is required." },
        { status: 400 }
      );
    }
    patch.firstName = firstName;
  }

  if (body?.lastName !== undefined) {
    patch.lastName = String(body.lastName).trim();
  }

  if (body?.email !== undefined) {
    const email = String(body.email).trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
      return NextResponse.json(
        { error: "A valid email address is required." },
        { status: 400 }
      );
    }
    patch.email = email;
  }

  if (body?.phone !== undefined) {
    patch.phone = String(body.phone).trim();
  }

  if (body?.identityType !== undefined) {
    if (!IDENTITY_TYPES.includes(body.identityType)) {
      return NextResponse.json(
        { error: `Identity type must be one of: ${IDENTITY_TYPES.join(", ")}.` },
        { status: 400 }
      );
    }
    patch.identityType = body.identityType;
  }

  if (body?.identityNumber !== undefined) {
    patch.identityNumber = String(body.identityNumber).trim();
  }

  if (body?.identityImage !== undefined) {
    patch.identityImage = String(body.identityImage || "");
  }

  if (body?.deliverymanImage !== undefined) {
    patch.deliverymanImage = String(body.deliverymanImage || "");
  }

  if (body?.status !== undefined) {
    if (!STATUSES.includes(body.status)) {
      return NextResponse.json(
        { error: `Status must be one of: ${STATUSES.join(", ")}.` },
        { status: 400 }
      );
    }
    patch.status = body.status;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json(
      { error: "No valid fields were provided to update." },
      { status: 400 }
    );
  }

  try {
    const updated = await updateDeliveryman(id, patch);
    if (!updated) {
      return NextResponse.json(
        { error: "Delivery man not found." },
        { status: 404 }
      );
    }
    return NextResponse.json(updated);
  } catch (error) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { error: "This email is already registered." },
        { status: 409 }
      );
    }
    console.error("Deliveryman update error:", error);
    return NextResponse.json(
      { error: "Could not update the delivery man. Please try again." },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/deliverymen/:id
export async function DELETE(_request, ctx) {
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await ctx.params;
  const deleted = await deleteDeliveryman(id);
  if (!deleted) {
    return NextResponse.json({ error: "Delivery man not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true, id: deleted.id });
}
