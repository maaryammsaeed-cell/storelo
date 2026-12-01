import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Customer from "@/lib/models/Customer";
import { verifyOtp } from "@/lib/otp";
import {
  hashPassword,
  createCustomerToken,
  setAuthCookie,
  normalizeEmail,
  isEmail,
  passwordProblem,
  safeNext,
} from "@/lib/customerAuth";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);

    const email = normalizeEmail(body?.email);
    const code = String(body?.code ?? "").trim();
    const password = String(body?.password ?? "");
    const confirmPassword = String(body?.confirmPassword ?? "");

    if (!isEmail(email) || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: "INVALID_INPUT", message: "Invalid request." },
        { status: 400 }
      );
    }

    const pwProblem = passwordProblem(password);
    if (pwProblem) {
      return NextResponse.json(
        { error: "PASSWORD_WEAK", message: pwProblem },
        { status: 400 }
      );
    }
    if (password !== confirmPassword) {
      return NextResponse.json(
        { error: "PASSWORD_MISMATCH", message: "Passwords do not match." },
        { status: 400 }
      );
    }

    await connectDB();

    const result = await verifyOtp(email, "reset", code);
    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.error,
          message: "Invalid or expired code. Please request a new one.",
        },
        { status: 400 }
      );
    }

    const customer = await Customer.findOne({ email }).select("+passwordHash");
    if (!customer) {
      return NextResponse.json(
        { error: "RESET_FAILED", message: "Invalid or expired code." },
        { status: 400 }
      );
    }

    customer.passwordHash = await hashPassword(password);
    customer.tokenVersion = (customer.tokenVersion || 0) + 1; // sab purane sessions dead
    customer.failedLoginAttempts = 0;
    customer.lockedUntil = null;
    customer.emailVerified = true;
    await customer.save();

    const token = await createCustomerToken(customer);
    const response = NextResponse.json({
      ok: true,
      redirectTo: safeNext(body?.next, "/account/orders"),
    });
    setAuthCookie(response, token);
    return response;
  } catch (error) {
    console.error("RESET PASSWORD ERROR:", error);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}