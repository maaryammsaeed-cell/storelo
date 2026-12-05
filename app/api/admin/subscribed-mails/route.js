import { NextResponse, connection } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { listSubscribedMails } from "@/lib/repo/subscribedMails";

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
    const subscribers = await listSubscribedMails();
    return NextResponse.json(subscribers);
  } catch (error) {
    console.error("List subscribed mails error:", error?.message);
    return NextResponse.json(
      { error: "Unable to load subscribed mail list." },
      { status: 500 }
    );
  }
}
