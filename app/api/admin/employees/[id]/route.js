 import { NextResponse, connection } from "next/server";
    import { cookies } from "next/headers";
    import { verifyToken } from "@/lib/auth";
    import { deleteEmployee } from "@/lib/repo/employees";
    
    async function getAdmin() {
      const store = await cookies();
      const token = store.get("admin_token")?.value;
      return token ? await verifyToken(token) : null;
    }
    
    export async function DELETE(_request, ctx) {
      await connection();
      const admin = await getAdmin();
      if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    
      const { id } = await ctx.params;
      const deleted = await deleteEmployee(id);
      if (!deleted) {
        return NextResponse.json({ error: "Employee not found." }, { status: 404 });
      }
    
      return NextResponse.json({ ok: true });
    }