import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import connectDB from "@/lib/mongodb";
import Customer from "@/lib/models/Customer";
import {
  createCustomerToken,
  setAuthCookie,
  verifyPassword,
  normalizeEmail,
  safeNext,
} from "@/lib/customerAuth";

const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;
const GENERIC = "Email or password is incorrect.";

// Timing enumeration rokne ke liye dummy hash
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    const email = normalizeEmail(body?.email);
    const password = String(body?.password ?? "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "FIELDS_REQUIRED", message: "Please fill in all fields." },
        { status: 400 }
      );
    }

    await connectDB();

    const customer = await Customer.findOne({ email }).select("+passwordHash");
    if (!customer) {
      await verifyPassword(password, DUMMY_HASH); // same timing
      return NextResponse.json(
        { error: "INVALID_CREDENTIALS", message: GENERIC },
        { status: 401 }
      );
    }

    if (customer.lockedUntil && customer.lockedUntil.getTime() > Date.now()) {
      return NextResponse.json(
        {
          error: "ACCOUNT_LOCKED",
          message: "Too many attempts. Please try again in 15 minutes.",
        },
        { status: 423 }
      );
    }

    const correct = await verifyPassword(password, customer.passwordHash);

    if (!correct) {
      const attempts = (customer.failedLoginAttempts || 0) + 1;
      const shouldLock = attempts >= MAX_FAILS;

      customer.failedLoginAttempts = shouldLock ? 0 : attempts;
      customer.lockedUntil = shouldLock
        ? new Date(Date.now() + LOCK_MS)
        : null;
      await customer.save();

      return NextResponse.json(
        { error: "INVALID_CREDENTIALS", message: GENERIC },
        { status: 401 }
      );
    }

    // Password sahi hai → ab verified check (warna email existence leak hoti)
    if (!customer.emailVerified) {
      return NextResponse.json(
        {
          error: "EMAIL_NOT_VERIFIED",
          message: "Please verify your email before signing in.",
          email: customer.email,
        },
        { status: 403 }
      );
    }

    customer.failedLoginAttempts = 0;
    customer.lockedUntil = null;
    customer.lastLoginAt = new Date();
    await customer.save();

    const token = await createCustomerToken(customer);
    const response = NextResponse.json({
      ok: true,
      redirectTo: safeNext(body?.next, "/account/orders"),
    });
    setAuthCookie(response, token);
    return response;
  } catch (error) {
    console.error("SIGNIN ERROR:", error);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}