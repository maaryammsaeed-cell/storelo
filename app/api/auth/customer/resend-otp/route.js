import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Customer from "@/lib/models/Customer";
import PendingSignup from "@/lib/models/PendingSignup";
import { canSendOtp, issueOtp } from "@/lib/otp";
import { sendOtpEmail } from "@/lib/mailer";
import { normalizeEmail, isEmail } from "@/lib/customerAuth";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    const email = normalizeEmail(body?.email);
    const purpose = body?.purpose === "reset" ? "reset" : "signup";

    if (!isEmail(email)) {
      return NextResponse.json({ error: "EMAIL_INVALID" }, { status: 400 });
    }

    await connectDB();
let name = "";
    if (purpose === "signup") {
      const pending = await PendingSignup.exists({ email }) .lean();
      if (!pending) {
        return NextResponse.json(
          {
            error: "SIGNUP_EXPIRED",
            message: "Signup expired. Please create your account again.",
          },
          { status: 400 }
        );
      }
        name = pending.name || "";

    }

    const gate = await canSendOtp(email, purpose);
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

    // Reset me email existence reveal nahi karte
    if (purpose === "reset") {
      const customer = await Customer.findOne({ email }).select("emailVerified");
      if (!customer || !customer.emailVerified) {
        return NextResponse.json({ ok: true });
      }
    }
const code = await issueOtp(email, purpose);   // ⚠️ "signup" nahi, purpose
const site = request.headers.get("origin") || new URL(request.url).origin;
const sent = await sendOtpEmail(email, code, purpose, { name, site });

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
    console.error("RESEND OTP ERROR:", error);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}