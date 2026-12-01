import { NextResponse, connection } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { deleteEmployeeRole, updateEmployeeRole } from "@/lib/repo/employeeRoles";

async function getAdmin() {
  const store = await cookies();
  const token = store.get("admin_token")?.value;
  return token ? await verifyToken(token) : null;
}

export async function PATCH(request, ctx) {
  await connection();
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const body = await request.json().catch(() => ({}));
  const name = String(body?.name || "").trim();

  if (!name) {
    return NextResponse.json({ error: "Role name is required." }, { status: 400 });
  }

  try {
    const result = await updateEmployeeRole(id, {
      name,
      permissions: body?.permissions,
    });

    if (result.invalidId || result.notFound) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json(result.role);
  } catch (error) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { error: "Role with this name already exists." },
        { status: 409 }
      );
    }
    console.error("Employee role update error:", error);
    return NextResponse.json({ error: "Could not update role." }, { status: 500 });
  }
}

export async function DELETE(_request, ctx) {
  await connection();
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;

  try {
    const result = await deleteEmployeeRole(id);
    if (result.invalidId || result.notFound) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Employee role delete error:", error);
    return NextResponse.json({ error: "Could not delete role." }, { status: 500 });
  }
}
