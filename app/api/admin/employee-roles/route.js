import { NextResponse, connection } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { createEmployeeRole, listEmployeeRoles } from "@/lib/repo/employeeRoles";

async function getAdmin() {
  const store = await cookies();
  const token = store.get("admin_token")?.value;
  return token ? await verifyToken(token) : null;
}

export async function GET() {
  await connection();
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const roles = await listEmployeeRoles();
    return NextResponse.json(roles);
  } catch (error) {
    console.error("Employee roles list error:", error);
    return NextResponse.json({ error: "Could not load roles." }, { status: 500 });
  }
}

export async function POST(request) {
  await connection();
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const name = String(body?.name || "").trim();

  if (!name) {
    return NextResponse.json({ error: "Role name is required." }, { status: 400 });
  }

  try {
    const created = await createEmployeeRole({
      name,
      permissions: body?.permissions,
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { error: "Role with this name already exists." },
        { status: 409 }
      );
    }
    console.error("Employee role create error:", error);
    return NextResponse.json({ error: "Could not create role." }, { status: 500 });
  }
}
