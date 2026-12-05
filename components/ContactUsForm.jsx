"use client";

import { useState } from "react";
import { STORE_INFO } from "@/lib/storeInfo";

const INITIAL_FORM = {
  name: "",
  email: "",
  phone: "",
  subject: "",
  message: "",
};

const pillInputClass =
  "mt-1.5 w-full rounded-full border border-[#d4d4d4] bg-white px-4 py-2.5 text-sm text-[#222222] placeholder:text-[#9a9a9a] outline-none transition focus:border-[#222222] focus:ring-1 focus:ring-[#222222]";

export default function ContactUsForm({ supportEmail = "" }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const displayEmail =
    typeof supportEmail === "string" && supportEmail.trim()
      ? supportEmail.trim()
      : STORE_INFO.defaultEmail;

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const rawPhone = form.phone.trim();
    const formattedPhone = rawPhone.startsWith("+")
      ? rawPhone
      : `+92 ${rawPhone}`;

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: formattedPhone,
          subject: form.subject.trim(),
          message: form.message.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to submit your request.");
        return;
      }

      setSuccess(
        data.message ||
          "Thank you! Your request has been received by our support team."
      );
      setForm(INITIAL_FORM);
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8">
      <h1 className="text-center text-xl font-medium uppercase tracking-[0.14em] text-[#222222]">
        CONTACT US
      </h1>

      <div className="mt-10 grid grid-cols-1 gap-12 md:grid-cols-12">
        {/* Left: Customer Contact Form */}
        <form onSubmit={handleSubmit} className="space-y-5 md:col-span-7">
          <div>
            <label
              htmlFor="contact-name"
              className="block text-xs text-[#4a4a4a]"
            >
              Your Name <span className="text-red-500">*</span>
            </label>
            <input
              id="contact-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => updateField("name", e.target.value)}
              className={pillInputClass}
            />
          </div>

          <div>
            <label
              htmlFor="contact-email"
              className="block text-xs text-[#4a4a4a]"
            >
              Your Email <span className="text-red-500">*</span>
            </label>
            <input
              id="contact-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              className={pillInputClass}
            />
          </div>

          <div>
            <label
              htmlFor="contact-phone"
              className="block text-xs text-[#4a4a4a]"
            >
              Your Phone Number <span className="text-red-500">*</span>
            </label>
            <div className="mt-1.5 flex items-center overflow-hidden rounded-full border border-[#d4d4d4] bg-white px-4 py-2.5 focus-within:border-[#222222] focus-within:ring-1 focus-within:ring-[#222222]">
              <span className="mr-2.5 flex items-center gap-1.5 border-r border-[#e5e5e5] pr-2.5 text-xs font-medium text-[#333333]">
                <svg
                  className="h-3.5 w-5 rounded-[2px] border border-black/10"
                  viewBox="0 0 24 16"
                  aria-hidden="true"
                >
                  <rect width="6" height="16" fill="#ffffff" />
                  <rect x="6" width="18" height="16" fill="#01411C" />
                  <circle cx="15" cy="8" r="3.6" fill="#ffffff" />
                  <circle cx="16.1" cy="7.6" r="3" fill="#01411C" />
                </svg>
                <span>+92</span>
              </span>
              <input
                id="contact-phone"
                type="tel"
                required
                placeholder="Phone Number"
                value={form.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                className="min-w-0 flex-1 bg-transparent text-sm text-[#222222] placeholder:text-[#9a9a9a] outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="contact-subject"
              className="block text-xs text-[#4a4a4a]"
            >
              Subject <span className="text-red-500">*</span>
            </label>
            <input
              id="contact-subject"
              type="text"
              required
              value={form.subject}
              onChange={(e) => updateField("subject", e.target.value)}
              className={pillInputClass}
            />
          </div>

          <div>
            <label
              htmlFor="contact-message"
              className="block text-xs text-[#4a4a4a]"
            >
              Your Message <span className="text-red-500">*</span>
            </label>
            <textarea
              id="contact-message"
              required
              rows={5}
              value={form.message}
              onChange={(e) => updateField("message", e.target.value)}
              className="mt-1.5 w-full rounded-2xl border border-[#d4d4d4] bg-white px-4 py-3 text-sm text-[#222222] placeholder:text-[#9a9a9a] outline-none transition focus:border-[#222222] focus:ring-1 focus:ring-[#222222]"
            />
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
            >
              {error}
            </div>
          ) : null}

          {success ? (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800"
            >
              {success}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center rounded-full bg-[#222222] px-8 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-black disabled:opacity-60"
          >
            {submitting ? "Sending..." : "Submit Request"}
          </button>
        </form>

        {/* Right: Contact Information */}
        <div className="md:col-span-5 md:pl-4">
          <h2 className="text-sm font-medium uppercase tracking-[0.12em] text-[#222222]">
            CONTACT INFORMATION
          </h2>

          <div className="mt-5 space-y-5 text-sm leading-6 text-[#4a4a4a]">
            <div>
              <p>{STORE_INFO.addressLine1}</p>
              <p>{STORE_INFO.addressLine2}</p>
            </div>

            <div>
              <a
                href={`mailto:${displayEmail}`}
                className="transition hover:text-black hover:underline"
              >
                {displayEmail}
              </a>
            </div>

            <div className="space-y-2">
              {STORE_INFO.phones.map((phone) => (
                <p key={phone}>
                  <a
                    href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                    className="transition hover:text-black"
                  >
                    {phone}
                  </a>
                </p>
              ))}
            </div>

            <p className="pt-2 text-xs text-[#777777]">{STORE_INFO.hours}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
