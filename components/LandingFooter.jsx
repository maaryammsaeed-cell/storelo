"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, Phone, Store, Truck, RotateCcw } from "lucide-react";
import { STORE_INFO } from "@/lib/storeInfo";

const SERVICE_HIGHLIGHTS = [
  {
    label: "ORDER TRACKING",
    href: "/order-tracking",
    icon: "truck",
  },
  {
    label: "EXCHANGES & RETURNS",
    href: "/exchange-return-policy",
    icon: "return",
  },
  {
    label: "OUR STORES",
    href: "/store-locator",
    icon: "store",
  },
];

const CUSTOMER_CARE_LINKS = [
  { label: "FAQs", href: "/faqs" },
  { label: "EXCHANGE & RETURN POLICY", href: "/exchange-return-policy" },
  { label: "CONTACT US", href: "/contact-us" },
];

const INFORMATION_LINKS = [
  { label: "ABOUT US", href: "/about-us" },
  { label: "PRIVACY POLICY", href: "/privacy-policy" },
  { label: "PAYMENTS", href: "/payments" },
  { label: "STORE LOCATOR", href: "/store-locator" },
  { label: "FABRIC GLOSSARY", href: "/fabric-glossary" },
  { label: "BLOGS", href: "/blogs" },
];

function ServiceHighlightIcon({ type }) {
  const cls = "mx-auto h-7 w-7 stroke-[1.4] text-[#2b2b2b]";
  if (type === "truck") return <Truck className={cls} aria-hidden="true" />;
  if (type === "return") return <RotateCcw className={cls} aria-hidden="true" />;
  return <Store className={cls} aria-hidden="true" />;
}

export default function LandingFooter({
  storeName = STORE_INFO.name,
  supportEmail = "",
}) {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const displayEmail =
    typeof supportEmail === "string" && supportEmail.trim()
      ? supportEmail.trim()
      : STORE_INFO.defaultEmail;

  async function handleSubscribe(e) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;

    setSubmitting(true);
    setFeedback({ type: "", text: "" });

    try {
      const res = await fetch("/api/subscribed-mails", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Unable to subscribe. Please try again.",
        });
        return;
      }

      setFeedback({
        type: "success",
        text: data.message || "Thank you for subscribing!",
      });
      if (!data.alreadySubscribed) {
        setEmail("");
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Network error. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer className="relative z-10 mt-auto w-full border-t border-[#e5e2db] bg-white text-[#222222]">
      {/* Top 3-column service highlights strip */}
      <div className="border-b border-[#eeeeee]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-5 py-7 sm:grid-cols-3 sm:px-8">
          {SERVICE_HIGHLIGHTS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group flex flex-col items-center justify-center text-center transition hover:opacity-75"
            >
              <ServiceHighlightIcon type={item.icon} />
              <span className="mt-2.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[#3a3a3a]">
                {item.label}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Main 4-column footer links & mail list signup */}
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* Column 1: Contact Us */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#1f2119]">
              CONTACT US
            </h3>
            <ul className="mt-5 space-y-3.5 text-xs text-[#444444]">
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 stroke-[1.5] text-[#444444]" />
                <a
                  href={`mailto:${displayEmail}`}
                  className="break-all transition hover:text-black hover:underline"
                >
                  {displayEmail}
                </a>
              </li>
              {STORE_INFO.phones.map((phone) => (
                <li key={phone} className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 stroke-[1.5] text-[#444444]" />
                  <a
                    href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                    className="transition hover:text-black"
                  >
                    {phone}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: Customer Care */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#1f2119]">
              CUSTOMER CARE
            </h3>
            <ul className="mt-5 space-y-3 text-xs tracking-[0.04em] text-[#444444]">
              {CUSTOMER_CARE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="transition hover:text-black hover:underline"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Information */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#1f2119]">
              INFORMATION
            </h3>
            <ul className="mt-5 space-y-3 text-xs tracking-[0.04em] text-[#444444]">
              {INFORMATION_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="transition hover:text-black hover:underline"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Subscribed Mail List */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#1f2119]">
              SUBSCRIBED MAIL LIST
            </h3>
            <p className="mt-4 text-[11px] uppercase leading-relaxed tracking-[0.05em] text-[#444444]">
              SUBSCRIBE TO OUR MAIL LIST FOR EXCLUSIVE UPDATES
            </p>

            <form
              onSubmit={handleSubscribe}
              className="mt-4 flex items-stretch overflow-hidden rounded-md border border-[#333333] bg-white focus-within:ring-1 focus-within:ring-[#111111]"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                aria-label="Email address for subscribed mail list"
                className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-xs text-[#222222] placeholder:text-[#888888] outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="shrink-0 bg-[#222222] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-white transition hover:bg-black disabled:opacity-60"
              >
                {submitting ? "..." : "SUBSCRIBE"}
              </button>
            </form>

            {feedback.text && (
              <p
                role="status"
                className={`mt-2 text-xs ${
                  feedback.type === "error"
                    ? "text-red-600"
                    : "text-emerald-700"
                }`}
              >
                {feedback.text}
              </p>
            )}

            {/* Social Icons */}
            <div className="mt-5 flex items-center gap-5 text-[#111111]">
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="transition hover:opacity-65"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                  <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z" />
                </svg>
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="transition hover:opacity-65"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube"
                className="transition hover:opacity-65"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                  <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.75 12 4.75 12 4.75s-5.93 0-7.64.49A2.75 2.75 0 0 0 2.42 7.2 28.7 28.7 0 0 0 2 12a28.7 28.7 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.95c1.71.49 7.64.49 7.64.49s5.93 0 7.64-.49a2.75 2.75 0 0 0 1.94-1.95A28.7 28.7 0 0 0 22 12a28.7 28.7 0 0 0-.42-4.81ZM10 15.1V8.9l5.2 3.1L10 15.1Z" />
                </svg>
              </a>
              <a
                href="https://tiktok.com"
                target="_blank"
                rel="noreferrer"
                aria-label="TikTok"
                className="transition hover:opacity-65"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                  <path d="M16.6 5.82s.51.5 0 0A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom copyright & payment badges */}
      <div className="border-t border-[#eeeeee]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-5 sm:flex-row sm:px-8">
          <p className="text-[11px] uppercase tracking-[0.08em] text-[#555555]">
            &copy; COPYRIGHT {STORE_INFO.copyrightYear}{" "}
            {(storeName || STORE_INFO.name).toUpperCase()}
          </p>

          <div className="flex items-center gap-4">
            {/* Mastercard badge */}
            <svg
              className="h-6 w-auto"
              viewBox="0 0 44 28"
              aria-label="Mastercard"
            >
              <circle cx="16" cy="14" r="10" fill="#EB001B" />
              <circle cx="28" cy="14" r="10" fill="#F79E1B" fillOpacity="0.9" />
            </svg>

            {/* Visa badge */}
            <span className="text-base font-extrabold italic tracking-tight text-[#1A1F71]">
              VISA
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
