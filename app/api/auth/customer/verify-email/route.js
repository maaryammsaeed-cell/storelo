import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Customer from "@/lib/models/Customer";
import PendingSignup from "@/lib/models/PendingSignup";
import { verifyOtp } from "@/lib/otp";
import {
  createCustomerToken,
  setAuthCookie,
  normalizeEmail,
  safeNext,
} from "@/lib/customerAuth";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
    }

    const email = normalizeEmail(body.email);
    const code = String(body.code ?? "").trim();

    if (!/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: "OTP_INVALID", message: "Please enter the 6-digit code." },
        { status: 400 }
      );
    }

    await connectDB();

    const pending = await PendingSignup.findOne({ email }).lean();
    if (!pending) {
      return NextResponse.json(
        {
          error: "SIGNUP_EXPIRED",
          message: "Signup expired. Please create your account again.",
        },
        { status: 400 }
      );
    }

    if (pending.expiresAt.getTime() < Date.now()) {
      await PendingSignup.deleteOne({ email });
      return NextResponse.json(
        { error: "SIGNUP_EXPIRED", message: "Signup expired. Please try again." },
        { status: 400 }
      );
    }

    const result = await verifyOtp(email, "signup", code);
    if (!result.ok) {
      const messages = {
        OTP_EXPIRED: "This code has expired. Please request a new one.",
        OTP_LOCKED: "Too many wrong attempts. Please request a new code.",
        OTP_INVALID: "Incorrect code. Please try again.",
      };
      return NextResponse.json(
        { error: result.error, message: messages[result.error] },
        { status: 400 }
      );
    }

    const parts = String(pending.name).split(" ").filter(Boolean);

    let customer;
    try {
      customer = await Customer.create({
        name: {
          firstname: parts[0] || "",
          lastname: parts.slice(1).join(" "),
        },
        email,
        username: email.split("@")[0],
        passwordHash: pending.passwordHash,
        emailVerified: true,
        emailVerifiedAt: new Date(),
        joinedDate: new Date(),
        status: "Active",
        tokenVersion: 0,
      });
    } catch (error) {
      if (error?.code === 11000) {
        return NextResponse.json(
          {
            error: "EMAIL_TAKEN",
            message: "This email is already registered. Please sign in.",
          },
          { status: 409 }
        );
      }
      throw error;
    }

    await PendingSignup.deleteOne({ email });

    const token = await createCustomerToken(customer);
    const response = NextResponse.json({
      ok: true,
      redirectTo: safeNext(body.next, "/account/orders"),
    });
    setAuthCookie(response, token);
    return response;
  } catch (error) {
    console.error("VERIFY EMAIL ERROR:", error);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}