"use client";

import { useState } from "react";
import {
  MapPin,
  Plus,
  Pencil,
  Trash2,
  Star,
  Loader2,
  X,
  Save,
  Home,
  Building2,
  Phone,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

const EMPTY = {
  label: "Home",
  fullName: "",
  phone: "",
  street: "",
  line2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "Pakistan",
  isDefault: false,
};

const inputClass =
  "w-full rounded-xl border border-[#e2ded5] bg-white px-3.5 py-2.5 text-sm text-[#1f2119] outline-none transition placeholder:text-[#b0aaa0] focus:border-[#b6677e] focus:ring-2 focus:ring-[#b6677e]/15";

const labelClass =
  "block text-xs font-medium uppercase tracking-wider text-[#77756d]";

export default function AddressBook({ initialAddresses = [] }) {
  const [list, setList] = useState(initialAddresses);
  const [editing, setEditing] = useState(null); // null | "new" | address id
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const keyOf = (address) => String(address?._id || address?.id || "");

  async function refresh() {
    const res = await fetch("/api/account/address", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (res.ok) setList(data.addresses || []);
  }

  function startNew() {
    setEditing("new");
    setForm(EMPTY);
    setError("");
    setNotice("");
  }

  function startEdit(address) {
    setEditing(keyOf(address));
    setForm({ ...EMPTY, ...address, isDefault: Boolean(address.isDefault) });
    setError("");
    setNotice("");
  }

  function cancel() {
    setEditing(null);
    setForm(EMPTY);
    setError("");
  }

  function change(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      const isNew = editing === "new";
      const payload = isNew ? form : { ...form, id: editing };

      const res = await fetch("/api/account/address", {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Unable to save the address. Please try again.");

      await refresh();
      setEditing(null);
      setForm(EMPTY);
      setNotice(isNew ? "Address added successfully." : "Address updated successfully.");
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(address) {
    const id = keyOf(address);
    if (!id) return;
    if (!window.confirm("Are you sure you want to delete this address?")) return;

    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/account/address", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Unable to delete the address. Please try again.");
      await refresh();
      setNotice("Address deleted successfully.");
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function makeDefault(address) {
    const id = keyOf(address);
    if (!id) return;

    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/account/address", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...address, id, isDefault: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Unable to set this as the default address. Please try again.");
      await refresh();
      setNotice("Default address updated successfully.");
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {error ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50/80 px-4 py-3 text-xs font-medium text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      ) : null}

      {notice ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{notice}</span>
        </div>
      ) : null}

      {list.length === 0 ? (
        <div className="flex items-center gap-3.5 rounded-2xl border border-dashed border-[#d8d3c7] bg-[#fbf9f6] p-5 text-xs text-[#7d796f]">
          <MapPin className="h-5 w-5 shrink-0 text-[#a39d8f]" />
          <p>You have not saved any addresses yet. Add your first delivery address below.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {list.map((address) => {
            const id = keyOf(address);
            const Icon = address.label === "Office" ? Building2 : Home;

            return (
              <div
                key={id}
                className="rounded-2xl border border-[#e8e4dc] bg-white p-5 shadow-2xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f4f1ea] text-[#1f2119]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold text-[#1f2119]">
                          {address.label || "Home"}
                        </h4>
                        {address.isDefault ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100/80 px-2 py-0.5 text-[10px] font-medium text-emerald-800">
                            <Star className="h-3 w-3" /> Default
                          </span>
                        ) : null}
                      </div>
                      {address.fullName ? (
                        <p className="mt-1 break-words text-xs font-medium text-[#55524b]">
                          {address.fullName}
                        </p>
                      ) : null}
                      <p className="mt-0.5 break-words text-xs text-[#55524b]">
                        {[address.street, address.line2].filter(Boolean).join(", ")}
                      </p>
                      <p className="break-words text-xs text-[#55524b]">
                        {[address.city, address.state, address.postalCode]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                      {address.phone ? (
                        <p className="mt-1 flex items-center gap-1 break-words text-[11px] text-[#7d796f]">
                          <Phone className="h-3 w-3 shrink-0" /> {address.phone}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!address.isDefault ? (
                      <button
                        type="button"
                        onClick={() => makeDefault(address)}
                        disabled={busy}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2ded4] px-3 py-1.5 text-[11px] font-medium text-[#55524b] transition hover:bg-[#f7f5f0] disabled:opacity-60"
                      >
                        <Star className="h-3.5 w-3.5" /> Set default
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => startEdit(address)}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2ded4] px-3 py-1.5 text-[11px] font-medium text-[#55524b] transition hover:bg-[#f7f5f0] disabled:opacity-60"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(address)}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-1.5 text-[11px] font-medium text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing ? (
        <form
          onSubmit={save}
          className="rounded-2xl border border-[#e8e4dc] bg-white p-6 shadow-2xs sm:p-7"
        >
          <div className="flex items-start justify-between border-b border-[#efece4] pb-4">
            <div>
              <h3 className="text-base font-semibold text-[#1f2119]">
                {editing === "new" ? "Add delivery address" : "Edit address"}
              </h3>
              <p className="mt-0.5 text-xs text-[#8b8679]">
                These details will be shared with our delivery partner to complete your order.
              </p>
            </div>
            <button
              type="button"
              onClick={cancel}
              aria-label="Close"
              className="rounded-lg p-1.5 text-[#8b8679] transition hover:bg-[#f4f1ea] hover:text-[#1f2119]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="label" className={labelClass}>
                Address label
              </label>
              <select
                id="label"
                name="label"
                value={form.label}
                onChange={change}
                className={`${inputClass} mt-2`}
              >
                <option value="Home">Home</option>
                <option value="Office">Office</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label htmlFor="fullName" className={labelClass}>
                Full name
              </label>
              <input
                id="fullName"
                name="fullName"
                value={form.fullName}
                onChange={change}
                placeholder="e.g. Ali Khan"
                className={`${inputClass} mt-2`}
              />
            </div>

            <div>
              <label htmlFor="phone" className={labelClass}>
                Phone
              </label>
              <input
                id="phone"
                name="phone"
                value={form.phone}
                onChange={change}
                placeholder="e.g. 0300 1234567"
                className={`${inputClass} mt-2`}
              />
            </div>

            <div>
              <label htmlFor="city" className={labelClass}>
                City
              </label>
              <input
                id="city"
                name="city"
                value={form.city}
                onChange={change}
                placeholder="e.g. Lahore"
                required
                className={`${inputClass} mt-2`}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="street" className={labelClass}>
                Street address
              </label>
              <input
                id="street"
                name="street"
                value={form.street}
                onChange={change}
                placeholder="e.g. House 42, Main Boulevard"
                required
                className={`${inputClass} mt-2`}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="line2" className={labelClass}>
                Apartment / area (optional)
              </label>
              <input
                id="line2"
                name="line2"
                value={form.line2}
                onChange={change}
                placeholder="e.g. Flat 3B, Block B"
                className={`${inputClass} mt-2`}
              />
            </div>

            <div>
              <label htmlFor="state" className={labelClass}>
                Province / state
              </label>
              <input
                id="state"
                name="state"
                value={form.state}
                onChange={change}
                placeholder="e.g. Punjab"
                className={`${inputClass} mt-2`}
              />
            </div>

            <div>
              <label htmlFor="postalCode" className={labelClass}>
                Postal code
              </label>
              <input
                id="postalCode"
                name="postalCode"
                value={form.postalCode}
                onChange={change}
                placeholder="e.g. 54000"
                className={`${inputClass} mt-2`}
              />
            </div>
          </div>

          <label className="mt-5 flex items-center gap-2 text-xs text-[#55524b]">
            <input
              type="checkbox"
              checked={Boolean(form.isDefault)}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  isDefault: event.target.checked,
                }))
              }
              className="h-4 w-4 rounded border-[#c9c3b6] accent-[#1f2119]"
            />
            Set as my default address
          </label>

          <div className="mt-8 flex items-center justify-end gap-3 border-t border-[#efece4] pt-5">
            <button
              type="button"
              onClick={cancel}
              disabled={busy}
              className="rounded-xl border border-[#e2ded4] px-5 py-2.5 text-xs font-medium text-[#55524b] transition hover:bg-[#f7f5f0] disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1f2119] px-6 py-2.5 text-xs font-medium text-white shadow-xs transition hover:bg-[#343729] disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {busy ? "Saving..." : "Save address"}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-2 rounded-xl border border-dashed border-[#d8d3c7] bg-white px-5 py-3 text-xs font-medium text-[#1f2119] transition hover:border-[#b6677e] hover:bg-[#fbf9f6]"
        >
          <Plus className="h-4 w-4" /> Add new address
        </button>
      )}
    </div>
  );
}