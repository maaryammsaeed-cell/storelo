import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

// Sirf ye pages login maangte hain. Baqi sab (storefront, cart, checkout,
// messages) guest ke liye khule hain.
const PROTECTED_PREFIXES = ["/account"];

const GUEST_ONLY = ["/signin", "/signup", "/forgot-password"];

async function readSession(request) {
  const token = request.cookies.get("customer_token")?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(process.env.CUSTOMER_JWT_SECRET)
    );
    return payload.role === "customer" ? payload : null;
  } catch {
    return null;
  }
}

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );

  const session = await readSession(request);

  // Login/signup pages — logged-in customer ko wapas bhejo
  if (session && GUEST_ONLY.includes(pathname)) {
    return NextResponse.redirect(new URL("/account/orders", request.url));
  }

  if (!isProtected) {
    return NextResponse.next();
  }

  if (!session) {
    const url = new URL("/signin", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};