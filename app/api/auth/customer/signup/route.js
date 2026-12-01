import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Customer from "@/lib/models/Customer";
import PendingSignup from "@/lib/models/PendingSignup";
import {
  hashPassword,
  normalizeEmail,
  isEmail,
  passwordProblem,
} from "@/lib/customerAuth";
import { canSendOtp, issueOtp } from "@/lib/otp";
import { sendOtpEmail } from "@/lib/mailer";

const PENDING_TTL_MS = 24 * 60 * 60 * 1000;

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
    }

    const name = String(body.name ?? "").trim().slice(0, 120);
    const email = normalizeEmail(body.email);
    const password = String(body.password ?? "");
    const confirmPassword = String(body.confirmPassword ?? "");

    if (name.length < 2) {
      return NextResponse.json(
        { error: "NAME_REQUIRED", message: "Please enter your full name." },
        { status: 400 }
      );
    }
    if (!isEmail(email)) {
      return NextResponse.json(
        { error: "EMAIL_INVALID", message: "Please enter a valid email." },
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

    const exists = await Customer.exists({ email });
    if (exists) {
      return NextResponse.json(
        {
          error: "EMAIL_TAKEN",
          message: "This email is already registered. Please sign in.",
        },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    await PendingSignup.findOneAndUpdate(
      { email },
      {
        $set: {
          name,
          passwordHash,
          expiresAt: new Date(Date.now() + PENDING_TTL_MS),
        },
      },
      { upsert: true }
    );

    const gate = await canSendOtp(email, "signup");
    if (!gate.ok) {
      return NextResponse.json(
        {
          error: "OTP_RATE_LIMIT",
          retryAfter: gate.retryAfter,
          message: "Please wait before requesting another code.",
        },
        { status: 429 }
      );
    }
const code = await issueOtp(email, "signup");
const site = request.headers.get("origin") || new URL(request.url).origin;
const sent = await sendOtpEmail(email, code, "signup", { name, site });

if (!sent.ok) {
  return NextResponse.json(
    {
      error: "EMAIL_SEND_FAILED",
      message: "Email could not be sent. Please try again.",
    },
    { status: 502 }
  );
}

return NextResponse.json({
  ok: true,
  message: "Verification code sent. Please check your email.",
});
  } catch (error) {
    console.error("SIGNUP ERROR:", error);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}

    export async function GET(request) {
      try {
        const { searchParams } = new URL(request.url);
        const rawEmail = searchParams.get("email") || "";
        const email = normalizeEmail(rawEmail);

        if (!isEmail(email)) {
          return NextResponse.json({ error: "Invalid email" }, { status: 400 });
        }

        await connectDB();
        const exists = await Customer.exists({ email });

        return NextResponse.json({
          exists: Boolean(exists),
        });
      } catch {
        return NextResponse.json({ error: "Server error" }, { status: 500 });
      }
    }