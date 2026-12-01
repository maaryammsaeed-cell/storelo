import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Customer from "@/lib/models/Customer";
import { canSendOtp, issueOtp } from "@/lib/otp";
import { sendOtpEmail } from "@/lib/mailer";
import { normalizeEmail, isEmail } from "@/lib/customerAuth";

const GENERIC = {
  ok: true,
  message: "If an account exists for this email, a reset code has been sent.",
};

export async function POST(request) {
  try {
    const body = await request.json().catch(() => null);
    const email = normalizeEmail(body?.email);

    if (!isEmail(email)) {
      return NextResponse.json(
        { error: "EMAIL_INVALID", message: "Please enter a valid email." },
        { status: 400 }
      );
    }

    await connectDB();

    const customer = await Customer.findOne({ email }).select("emailVerified name");
    if (!customer || !customer.emailVerified) {
      return NextResponse.json(GENERIC); // enumeration band
    }

    const gate = await canSendOtp(email, "reset");
    if (!gate.ok) {
      return NextResponse.json(GENERIC); // silent — user ko rate limit ka pata na chale
    }

  const code = await issueOtp(email, "reset");
const site = request.headers.get("origin") || new URL(request.url).origin;
await sendOtpEmail(email, code, "reset", {
  name: [customer.name?.firstname, customer.name?.lastname].filter(Boolean).join(" "),
  site,
});

    return NextResponse.json(GENERIC);
  } catch (error) {
    console.error("FORGOT PASSWORD ERROR:", error);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}