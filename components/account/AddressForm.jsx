"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Building,
  Phone,
  Check,
  AlertCircle,
  Loader2,
  Save,
  Home,
  CheckCircle2,
} from "lucide-react";

export default function AddressForm({ initialAddress, initialPhone }) {
  const router = useRouter();

  const [street, setStreet] = useState(initialAddress?.street || "");
  const [number, setNumber] = useState(initialAddress?.number || "");
  const [city, setCity] = useState(initialAddress?.city || "");
  const [state, setState] = useState(initialAddress?.state || "");
  const [zipcode, setZipcode] = useState(initialAddress?.zipcode || "");
  const [phone, setPhone] = useState(initialPhone || "");

  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const hasExistingAddress = Boolean(street || city || state);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      const res = await fetch("/api/account/address", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ street, number, city, state, zipcode, phone }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to update address.");
      }

      setSuccessMsg("Your shipping address has been saved successfully.");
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
      {/* Existing Address Snapshot */}
      {hasExistingAddress ? (
        <div className="rounded-2xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50/50 to-white p-5 shadow-2xs">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-100/70 text-emerald-800">
                <Home className="h-5 w-5" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-[#1f2119]">
                    Default Shipping Address
                  </h4>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-2 py-0.5 text-[10px] font-medium text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" /> Active
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#55524b]">
                  {number ? `${number}, ` : ""}
                  {street}
                </p>
                <p className="text-xs text-[#55524b]">
                  {[city, state, zipcode].filter(Boolean).join(", ")}
                </p>
                {phone ? (
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-[#7d796f]">
                    <Phone className="h-3 w-3" /> {phone}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3.5 rounded-2xl border border-dashed border-[#d8d3c7] bg-[#fbf9f6] p-5 text-xs text-[#7d796f]">
          <MapPin className="h-5 w-5 shrink-0 text-[#a39d8f]" />
          <p>
            No shipping address saved yet. Fill out the details below to enable
            speedy 1-click checkout for future orders.
          </p>
        </div>
      )}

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

      {/* Address Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#e8e4dc] bg-white p-6 shadow-2xs sm:p-7"
      >
        <div className="border-b border-[#efece4] pb-4">
          <h3 className="text-base font-semibold text-[#1f2119]">
            {hasExistingAddress ? "Update Shipping Address" : "Add Delivery Address"}
          </h3>
          <p className="mt-0.5 text-xs text-[#8b8679]">
            Courier partners will use these details to deliver your packages safely.
          </p>
        </div>

        <div className="mt-6 space-y-5">
          {/* Street Address */}
          <div>
            <label
              htmlFor="street"
              className="block text-xs font-medium uppercase tracking-wider text-[#77756d]"
            >
              Street Address / Area
            </label>
            <div className="relative mt-2">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#a39d8f]">
                <MapPin className="h-4 w-4" />
              </span>
              <input
                id="street"
                type="text"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="e.g. House 42, Main Boulevard, Block B"
                required
                className="w-full rounded-xl border border-[#e2ded5] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1f2119] outline-none transition placeholder:text-[#b0aaa0] focus:border-[#b6677e] focus:ring-2 focus:ring-[#b6677e]/15"
              />
            </div>
          </div>

          {/* House / Flat / Suite Number */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="number"
                className="block text-xs font-medium uppercase tracking-wider text-[#77756d]"
              >
                Apartment / Suite / Unit (Optional)
              </label>
              <div className="relative mt-2">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#a39d8f]">
                  <Building className="h-4 w-4" />
                </span>
                <input
                  id="number"
                  type="text"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  placeholder="e.g. Flat 3B"
                  className="w-full rounded-xl border border-[#e2ded5] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1f2119] outline-none transition placeholder:text-[#b0aaa0] focus:border-[#b6677e] focus:ring-2 focus:ring-[#b6677e]/15"
                />
              </div>
            </div>

            {/* City */}
            <div>
              <label
                htmlFor="city"
                className="block text-xs font-medium uppercase tracking-wider text-[#77756d]"
              >
                City
              </label>
              <div className="mt-2">
                <input
                  id="city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Lahore, Karachi, Islamabad"
                  required
                  className="w-full rounded-xl border border-[#e2ded5] bg-white py-2.5 px-3.5 text-sm text-[#1f2119] outline-none transition placeholder:text-[#b0aaa0] focus:border-[#b6677e] focus:ring-2 focus:ring-[#b6677e]/15"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {/* State / Province */}
            <div>
              <label
                htmlFor="state"
                className="block text-xs font-medium uppercase tracking-wider text-[#77756d]"
              >
                Province / State
              </label>
              <div className="mt-2">
                <input
                  id="state"
                  type="text"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="e.g. Punjab"
                  className="w-full rounded-xl border border-[#e2ded5] bg-white py-2.5 px-3.5 text-sm text-[#1f2119] outline-none transition placeholder:text-[#b0aaa0] focus:border-[#b6677e] focus:ring-2 focus:ring-[#b6677e]/15"
                />
              </div>
            </div>

            {/* Zipcode */}
            <div>
              <label
                htmlFor="zipcode"
                className="block text-xs font-medium uppercase tracking-wider text-[#77756d]"
              >
                Postal Code
              </label>
              <div className="mt-2">
                <input
                  id="zipcode"
                  type="text"
                  value={zipcode}
                  onChange={(e) => setZipcode(e.target.value)}
                  placeholder="e.g. 54000"
                  className="w-full rounded-xl border border-[#e2ded5] bg-white py-2.5 px-3.5 text-sm text-[#1f2119] outline-none transition placeholder:text-[#b0aaa0] focus:border-[#b6677e] focus:ring-2 focus:ring-[#b6677e]/15"
                />
              </div>
            </div>

            {/* Delivery Phone */}
            <div>
              <label
                htmlFor="phone"
                className="block text-xs font-medium uppercase tracking-wider text-[#77756d]"
              >
                Delivery Phone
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
                  placeholder="e.g. 0300 1234567"
                  className="w-full rounded-xl border border-[#e2ded5] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#1f2119] outline-none transition placeholder:text-[#b0aaa0] focus:border-[#b6677e] focus:ring-2 focus:ring-[#b6677e]/15"
                />
              </div>
            </div>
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
                Saving Address...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Address
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
