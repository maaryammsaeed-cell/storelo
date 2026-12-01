import { otpEmail } from "@/lib/emails/otp"; 

import nodemailer from "nodemailer";
import { orderConfirmationEmail } from "@/lib/emails/orderConfirmation";

const port = Number(process.env.SMTP_PORT || 465);

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port,
  secure: port === 465, // 465 = SSL, 587 = STARTTLS
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});
export async function sendOtpEmail(to, code, purpose, options = {}) {
  const { subject, text, html } = otpEmail({
    code,
    purpose,
    name: options.name || "",
    email: to,
    site: options.site || "",
  });

  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`[OTP:${purpose}] ${to} → ${code}`);
    return { ok: true, dev: true };
  }

  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to,
      subject,
      text,
      html,          // 👈 ye nayi line
    });

    return { ok: true };
  } catch (error) {
    console.error("OTP email error:", error.message);
    return { ok: false, error: "EMAIL_SEND_FAILED" };
  }
}

export async function sendOrderConfirmationEmail(order, settings = {}, origin = "") {
  const to = String(order?.customer?.email || "").trim();
  if (!to) return { ok: false, error: "NO_EMAIL" };

  const { subject, text, html } = orderConfirmationEmail(order, settings, origin);

  // Credentials nahi hain to dev fallback (terminal)
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`[ORDER EMAIL] ${to} → ${subject}`);
    return { ok: true, dev: true };
  }

  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to,
      subject,
      text,
      html,
    });
    return { ok: true };
  } catch (error) {
    console.error("Order email error:", error.message);
    return { ok: false, error: "EMAIL_SEND_FAILED" };
  }
}