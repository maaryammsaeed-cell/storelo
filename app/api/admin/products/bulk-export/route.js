import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { buildExportCsv } from "@/lib/productImport";
import { listProducts } from "@/lib/repo/products";

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_token")?.value;
  return token ? await verifyToken(token) : null;
}

// GET /api/admin/products/bulk-export → downloads all products as a CSV file
// that uses exactly the same columns as the bulk import template.
export async function GET() {
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const products = await listProducts({ includeDeleted: false });
  const csv = buildExportCsv(products);
  const date = new Date().toISOString().slice(0, 10);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="storelo-products-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
