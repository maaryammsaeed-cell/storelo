import { NextResponse, connection } from "next/server";
import { getCustomerSession, publicCustomer } from "@/lib/customerAuth";

export async function GET() {
  await connection();
  try {
    const customer = await getCustomerSession();
    if (!customer) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    return NextResponse.json({ customer: publicCustomer(customer) });
  } catch (error) {
    console.error("ME ERROR:", error);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}

