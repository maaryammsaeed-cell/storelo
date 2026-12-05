import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import {
  deleteContactRequest,
  updateContactRequest,
} from "@/lib/repo/contactRequests";

const ALLOWED_STATUSES = new Set(["New", "In Progress", "Resolved"]);

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_token")?.value;
  return token ? await verifyToken(token) : null;
}

export async function PATCH(request, ctx) {
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await ctx.params;
    const body = await request.json();
    const patch = {};

    if (body.status !== undefined) {
      if (!ALLOWED_STATUSES.has(body.status)) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      }
      patch.status = body.status;
    }

    if (body.adminNote !== undefined) {
      patch.adminNote = String(body.adminNote ?? "").trim().slice(0, 1000);
    }

    const updated = await updateContactRequest(id, patch);
    if (!updated) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Update contact request error:", error?.message);
    return NextResponse.json(
      { error: "Unable to update request." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, ctx) {
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await ctx.params;
    const removed = await deleteContactRequest(id);
    if (!removed) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Delete contact request error:", error?.message);
    return NextResponse.json(
      { error: "Unable to delete request." },
      { status: 500 }
    );
  }
}
