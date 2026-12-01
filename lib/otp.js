import crypto from "node:crypto";
import Otp from "@/lib/models/Otp";

const TTL_MS = 5 * 60 * 1000;        // 5 minute
const RESEND_MS = 60 * 1000;         // 60 second cooldown
const HOUR_MS = 60 * 60 * 1000;      // 1 ghanta
const HOURLY_LIMIT = 3;              // 3 OTP per hour
export const MAX_ATTEMPTS = 5;

function pepper() {
  const value = process.env.OTP_PEPPER;
  if (!value) throw new Error("OTP_PEPPER missing");
  return value;
}

function hashCode(code) {
  return crypto
    .createHmac("sha256", pepper())
    .update(String(code))
    .digest("hex");
}

export function generateCode() {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
}

export async function canSendOtp(email, purpose) {
  const doc = await Otp.findOne({ identifier: email, purpose }).lean();
  if (!doc) return { ok: true };

  const now = Date.now();
  const lastSent = doc.lastSentAt ? new Date(doc.lastSentAt).getTime() : 0;

  if (now - lastSent < RESEND_MS) {
    return {
      ok: false,
      retryAfter: Math.ceil((RESEND_MS - (now - lastSent)) / 1000),
    };
  }

  const windowStart = doc.windowStart ? new Date(doc.windowStart).getTime() : 0;
  const inWindow = now - windowStart < HOUR_MS;

  if (inWindow && doc.sendCount >= HOURLY_LIMIT) {
    return {
      ok: false,
      retryAfter: Math.ceil((HOUR_MS - (now - windowStart)) / 1000),
    };
  }

  return { ok: true };
}

export async function issueOtp(email, purpose) {
  const code = generateCode();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + TTL_MS);

  const existing = await Otp.findOne({ identifier: email, purpose }).lean();
  const windowStart = existing?.windowStart
    ? new Date(existing.windowStart).getTime()
    : 0;
  const inWindow = windowStart && now.getTime() - windowStart < HOUR_MS;

  const update = inWindow
    ? {
        $set: { codeHash: hashCode(code), attempts: 0, expiresAt, lastSentAt: now },
        $inc: { sendCount: 1 },
      }
    : {
        $set: {
          codeHash: hashCode(code),
          attempts: 0,
          expiresAt,
          lastSentAt: now,
          windowStart: now,
          sendCount: 1,
        },
      };

  await Otp.findOneAndUpdate({ identifier: email, purpose }, update, {
    upsert: true,
  });

  return code;
}

export async function verifyOtp(email, purpose, code) {
  const doc = await Otp.findOne({ identifier: email, purpose });
  if (!doc) return { ok: false, error: "OTP_INVALID" };

  if (doc.expiresAt.getTime() < Date.now()) {
    await Otp.deleteOne({ _id: doc._id });
    return { ok: false, error: "OTP_EXPIRED" };
  }

  if (doc.attempts >= MAX_ATTEMPTS) {
    return { ok: false, error: "OTP_LOCKED" };
  }

  const provided = Buffer.from(hashCode(code));
  const stored = Buffer.from(doc.codeHash);
  const match =
    provided.length === stored.length &&
    crypto.timingSafeEqual(provided, stored);

  if (!match) {
    doc.attempts += 1;
    await doc.save();
    return {
      ok: false,
      error: doc.attempts >= MAX_ATTEMPTS ? "OTP_LOCKED" : "OTP_INVALID",
    };
  }

  await Otp.deleteOne({ _id: doc._id }); // single-use
  return { ok: true };
}