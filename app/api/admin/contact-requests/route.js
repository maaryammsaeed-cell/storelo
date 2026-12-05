import { NextResponse, connection } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { listContactRequests } from "@/lib/repo/contactRequests";

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_token")?.value;
  return token ? await verifyToken(token) : null;
}

export async function GET() {
  await connection();

  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const requests = await listContactRequests();
    return NextResponse.json(requests);
  } catch (error) {
    console.error("List contact requests error:", error?.message);
    return NextResponse.json(
      { error: "Unable to load customer requests." },
      { status: 500 }
    );
  }
}
