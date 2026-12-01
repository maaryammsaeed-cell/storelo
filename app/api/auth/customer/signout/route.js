import { NextResponse } from "next/server";
import { clearAuthCookies } from "@/lib/customerAuth";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  clearAuthCookies(response); // customer_token + cart_id dono
  return response;
}