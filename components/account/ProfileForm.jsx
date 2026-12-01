"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Phone,
  ShieldCheck,
  Calendar,
  Check,
  AlertCircle,
  Loader2,
  Save,
} from "lucide-react";

export default function ProfileForm({ customer }) {
  const router = useRouter();

  const [firstname, setFirstname] = useState(customer?.name?.firstname || "");
  const [lastname, setLastname] = useState(customer?.name?.lastname || "");
  const [phone, setPhone] = useState(customer?.phone || "");

  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const email = customer?.email || "";
  const joinedDate = customer?.joinedDate || customer?.createdAt;
  let memberSince = "Recently joined";
  if (joinedDate) {
    const d = new Date(joinedDate);
    if (!Number.isNaN(d.getTime())) {
      memberSince = d.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      });
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstname, lastname, phone }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Failed to update profile.");
      }

      setSuccessMsg("Your personal information has been updated successfully.");
      router.refresh();
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      setErrorMsg(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Account Info Pill Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e8e4dc] bg-gradient-to-r from-white to-[#faf8f4] p-5 shadow-2xs">
        <div className="flex items-center gap-3.5">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#fbeaf0] text-sm font-bold text-[#b6677e]">
            {((firstname[0] || "") + (lastname[0] || "")).toUpperCase() || "CU"}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-[#1f2119]">
                {[firstname, lastname].filter(Boolean).join(" ") || "Your Account"}
              </h2>
              {customer?.emailVerified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200">
                  <ShieldCheck className="h-3 w-3 text-emerald-600" />
                  Verified
                </span>
              ) : null}
            </div>
            <p className="flex items-center gap-1.5 text-xs text-[#8b8679]">
              <Calendar className="h-3 w-3" /> Member since {memberSince}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[#efece4] bg-white px-3.5 py-2 text-right">
          <span className="block text-[10px] uppercase tracking-wider text-[#a39d8f]">
            Account Status
          </span>
          <span className="text-xs font-semibold text-[#1f2119]">
            {customer?.status || "Active Customer"}
          </span>
        </div>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs font-medium text-emerald-800 animate-in fade-in">
          <Check className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50/80 px-4 py-3 text-xs font-medium text-rose-800 animate-in fade-in">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#e8e4dc] bg-white p-6 shadow-2xs sm:p-7"
      >
        <div className="border-b border-[#efece4] pb-4">
          <h3 className="text-base font-semibold text-[#1f2119]">
            Personal Details
          </h3>
          <p className="mt-0.5 text-xs text-[#8b8679]">
            Manage your personal profile and contact information for your orders.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* First name */}
          <div>
            <label
              htmlFor="firstname"
              className="block text-xs font-medium uppercase tracking-wider text-[#77756d]"
            >
              First Name
            </label>
            <div className="relative mt-2">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#a39d8f]">
                <User className="h-4 w-4" />
              </span>
              <input
                id="firstname"
                type="text"
                value={firstname}
                onChange={(e) => setFirstname(e.target.value)}
                placeholder="e.g. Ayesha"
                required
                className="w-full rounded-xl border border-[#e2ded5] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1f2119] outline-none transition placeholder:text-[#b0aaa0] focus:border-[#b6677e] focus:ring-2 focus:ring-[#b6677e]/15"
              />
            </div>
          </div>

          {/* Last name */}
          <div>
            <label
              htmlFor="lastname"
              className="block text-xs font-medium uppercase tracking-wider text-[#77756d]"
            >
              Last Name
            </label>
            <div className="relative mt-2">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#a39d8f]">
                <User className="h-4 w-4" />
              </span>
              <input
                id="lastname"
                type="text"
                value={lastname}
                onChange={(e) => setLastname(e.target.value)}
                placeholder="e.g. Khan"
                required
                className="w-full rounded-xl border border-[#e2ded5] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1f2119] outline-none transition placeholder:text-[#b0aaa0] focus:border-[#b6677e] focus:ring-2 focus:ring-[#b6677e]/15"
              />
            </div>
          </div>

          {/* Email (Readonly) */}
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="email"
                className="block text-xs font-medium uppercase tracking-wider text-[#77756d]"
              >
                Email Address
              </label>
              <span className="text-[10px] text-[#99958a]">Read-only</span>
            </div>
            <div className="relative mt-2">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#a39d8f]">
                <Mail className="h-4 w-4" />
              </span>
              <input
                id="email"
                type="email"
                value={email}
                disabled
                className="w-full cursor-not-allowed rounded-xl border border-[#e8e4dc] bg-[#f9f8f6] py-2.5 pl-10 pr-3.5 text-sm text-[#77756d]"
              />
            </div>
            <p className="mt-1 text-[11px] text-[#99958a]">
              Email is linked to your account credentials.
            </p>
          </div>

          {/* Phone */}
          <div>
            <label
              htmlFor="phone"
              className="block text-xs font-medium uppercase tracking-wider text-[#77756d]"
            >
              Phone Number
            </label>
            <div className="relative mt-2">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#a39d8f]">
                <Phone className="h-4 w-4" />
              </span>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +92 300 1234567"
                className="w-full rounded-xl border border-[#e2ded5] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1f2119] outline-none transition placeholder:text-[#b0aaa0] focus:border-[#b6677e] focus:ring-2 focus:ring-[#b6677e]/15"
              />
            </div>
            <p className="mt-1 text-[11px] text-[#99958a]">
              Used for courier delivery updates and SMS tracking.
            </p>
          </div>
        </div>

        {/* Action */}
        <div className="mt-8 flex items-center justify-end border-t border-[#efece4] pt-5">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1f2119] px-6 py-2.5 text-xs font-medium text-white shadow-xs transition hover:bg-[#343729] disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving Changes...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
