import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import connectDB from "@/lib/mongodb";
import Customer from "@/lib/models/Customer";

export const CUSTOMER_COOKIE = "customer_token";
export const CART_COOKIE = "cart_id";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 din

function secretKey() {
  const value = process.env.CUSTOMER_JWT_SECRET;
  if (!value || value.length < 32) {
    throw new Error("CUSTOMER_JWT_SECRET missing or shorter than 32 chars");
  }
  return new TextEncoder().encode(value);
}

export function customerBadge(customer) {
  if (!customer) return null;
  const first = customer.name?.firstname || "";
  const last = customer.name?.lastname || "";
  const initials = `${first[0] || ""}${last[0] || ""}`.toUpperCase() || "CU";
  return { initials, firstName: first, avatarUrl: customer.avatarUrl || "" };
}

/* ── Password ─────────────────────────────── */

export async function hashPassword(plain) {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(plain, hash) {
  if (!hash) return false;
  return bcrypt.compare(plain, hash);
}

/* ── Token ────────────────────────────────── */

export async function createCustomerToken(customer) {
  return new SignJWT({
    role: "customer",
    tokenVersion: Number(customer.tokenVersion) || 0,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(customer._id))
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secretKey());
}

export async function verifyCustomerToken(token) {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (payload.role !== "customer") return null;
    return payload;
  } catch {
    return null;
  }
}

/* ── Cookie ───────────────────────────────── */

export function setAuthCookie(response, token) {
  response.cookies.set(CUSTOMER_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export function clearAuthCookies(response) {
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  };
  response.cookies.set(CUSTOMER_COOKIE, "", options);
  response.cookies.set(CART_COOKIE, "", options);
}

/* ── Session ──────────────────────────────── */

export async function getCustomerSession() {
  const store = await cookies();
  const token = store.get(CUSTOMER_COOKIE)?.value;
  if (!token) return null;

  const payload = await verifyCustomerToken(token);
  if (!payload?.sub) return null;

  await connectDB();
  const customer = await Customer.findById(payload.sub).lean();
  if (!customer) return null;

  if (Number(payload.tokenVersion) !== Number(customer.tokenVersion)) {
    return null; // logout-everywhere / password reset ke baad
  }

  return customer;
}

/* ── Response helpers ─────────────────────── */

export function publicCustomer(customer) {
  if (!customer) return null;
  const doc =
    typeof customer.toObject === "function" ? customer.toObject() : customer;

  const rawDate = doc.joinedDate || doc.createdAt;
  const joinedDate = rawDate
    ? rawDate instanceof Date
      ? rawDate.toISOString()
      : String(rawDate)
    : null;

  return {
    id: String(doc._id || ""),
    name: {
      firstname: doc.name?.firstname || "",
      lastname: doc.name?.lastname || "",
    },
    email: doc.email || "",
    phone: doc.phone || "",
    address: doc.address || {},
    status: doc.status || "Active",
    emailVerified: Boolean(doc.emailVerified),
    joinedDate,
    createdAt: joinedDate,
  };
}



const ALLOWED_NEXT = [
  /^\/$/,
  /^\/checkout(\/|$)/,
  /^\/account(\/|$)/,
  /^\/cart(\/|$)/,
  /^\/products\/[^/]+$/,
  /^\/messages(\/|$)/,
];

export function safeNext(value, fallback = "/account/orders") {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  return ALLOWED_NEXT.some((rule) => rule.test(value)) ? value : fallback;
}

/* ── Validation ───────────────────────────── */

export function normalizeEmail(value) {
  return String(value ?? "").trim().toLowerCase();
}

export function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function passwordProblem(password) {
      if (typeof password !== "string" || password.length < 8) {
        return "Password must be at least 8 characters.";
      }
      if (!/[A-Z]/.test(password)) return "Password must contain an uppercase letter.";
      if (!/[a-z]/.test(password)) return "Password must contain a lowercase letter.";
      if (!/[0-9]/.test(password)) return "Password must contain a number.";
      if (!/[!@#$%^&*]/.test(password)) return "Password must contain a special character.";
      if (Buffer.byteLength(password, "utf8") > 72) {
        return "Password is too long (max 72 bytes).";
      }
      return null;
    }