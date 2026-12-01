import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { createDeliveryman, listDeliverymen } from "@/lib/repo/deliverymen";

const IDENTITY_TYPES = ["Passport", "CNIC", "Driving License"];
const STATUSES = ["Active", "Inactive"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_token")?.value;
  return token ? await verifyToken(token) : null;
}

// GET /api/admin/deliverymen → all delivery men (newest first)
export async function GET() {
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const deliverymen = await listDeliverymen();
  return NextResponse.json(deliverymen);
}

// POST /api/admin/deliverymen → add a new delivery man
export async function POST(request) {
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const firstName = String(body?.firstName || "").trim();
  const lastName = String(body?.lastName || "").trim();
  const email = String(body?.email || "").trim().toLowerCase();

  if (!firstName) {
    return NextResponse.json({ error: "First name is required." }, { status: 400 });
  }
  if (!EMAIL_PATTERN.test(email)) {
    return NextResponse.json(
      { error: "A valid email address is required." },
      { status: 400 }
    );
  }

  const identityType = IDENTITY_TYPES.includes(body?.identityType)
    ? body.identityType
    : "Passport";
  const status = STATUSES.includes(body?.status) ? body.status : "Active";

  try {
    const created = await createDeliveryman({
      firstName,
      lastName,
      email,
      phone: String(body?.phone || "").trim(),
      identityType,
      identityNumber: String(body?.identityNumber || "").trim(),
      identityImage: String(body?.identityImage || ""),
      deliverymanImage: String(body?.deliverymanImage || ""),
      status,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { error: "This email is already registered." },
        { status: 409 }
      );
    }
    console.error("Deliveryman create error:", error);
    return NextResponse.json(
      { error: "Could not save the delivery man. Please try again." },
      { status: 500 }
    );
  }
}
