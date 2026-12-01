"use client";

import { useState } from "react";
import Link from "next/link";

const IDENTITY_TYPES = ["Passport", "CNIC", "Driving License"];
const STATUS_OPTIONS = ["Active", "Inactive"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  identityType: "Passport",
  identityNumber: "",
  status: "Active",
};

const INPUT_CLASS =
  "w-full rounded-xl border border-pink-100 bg-white px-3 py-2 text-sm text-[#3f1d2e] outline-none transition placeholder:text-[#c9a6b4] focus:border-pink-300 focus:ring-2 focus:ring-pink-100";

async function uploadImage(file) {
  const data = new FormData();
  data.append("file", file);

  const res = await fetch("/api/admin/upload", { method: "POST", body: data });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Image upload failed.");
  return json.url;
}

export default function AddDeliverymanPage() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [identityFile, setIdentityFile] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [identityPreview, setIdentityPreview] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [formKey, setFormKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function pickImage(event, setFile, setPreview) {
    const file = event.target.files?.[0] || null;
    setFile(file);
    setPreview(file ? URL.createObjectURL(file) : "");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.firstName.trim()) {
      setError("First name is required.");
      return;
    }
    if (!EMAIL_PATTERN.test(form.email.trim())) {
      setError("A valid email address is required.");
      return;
    }

    setSaving(true);
    try {
      const identityImage = identityFile ? await uploadImage(identityFile) : "";
      const deliverymanImage = photoFile ? await uploadImage(photoFile) : "";

      const res = await fetch("/api/admin/deliverymen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, identityImage, deliverymanImage }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not save the delivery man.");
      }

      setForm(EMPTY_FORM);
      setIdentityFile(null);
      setPhotoFile(null);
      setIdentityPreview("");
      setPhotoPreview("");
      setFormKey((key) => key + 1);
      setSuccess(`${data.firstName || "Delivery man"} was added successfully.`);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="min-w-0 flex-1">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-pink-600">
            Deliveryman Section
          </p>
          <h1 className="font-playfair text-3xl text-[#831843] sm:text-4xl">
            Add Delivery Man
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#9d6b82]">
            Create a delivery man profile with contact details, identity
            information, and profile images.
          </p>
        </div>

        <Link
          href="/admin/deliverymen"
          className="rounded-xl border border-pink-200 bg-white px-4 py-2 text-sm font-semibold text-[#831843] shadow-sm transition hover:bg-pink-50"
        >
          Deliverymen List
        </Link>
      </header>

      {success && (
        <p
          role="status"
          className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          {success}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* General information */}
        <div className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm">
          <h2 className="font-playfair text-xl text-[#831843]">
            General Information
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="First name" required>
              <input
                className={INPUT_CLASS}
                value={form.firstName}
                onChange={(event) => update("firstName", event.target.value)}
                placeholder="First name"
                required
              />
            </Field>

            <Field label="Last name">
              <input
                className={INPUT_CLASS}
                value={form.lastName}
                onChange={(event) => update("lastName", event.target.value)}
                placeholder="Last name"
              />
            </Field>

            <Field label="Email" required>
              <input
                type="email"
                className={INPUT_CLASS}
                value={form.email}
                onChange={(event) => update("email", event.target.value)}
                placeholder="name@example.com"
                required
              />
            </Field>

            <Field label="Phone">
              <input
                className={INPUT_CLASS}
                value={form.phone}
                onChange={(event) => update("phone", event.target.value)}
                placeholder="03xx-xxxxxxx"
              />
            </Field>

            <Field label="Status">
              <select
                className={INPUT_CLASS}
                value={form.status}
                onChange={(event) => update("status", event.target.value)}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </div>

        {/* Identity information */}
        <div className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm">
          <h2 className="font-playfair text-xl text-[#831843]">
            Identity Information
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Identity type">
              <select
                className={INPUT_CLASS}
                value={form.identityType}
                onChange={(event) => update("identityType", event.target.value)}
              >
                {IDENTITY_TYPES.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Identity number">
              <input
                className={INPUT_CLASS}
                value={form.identityNumber}
                onChange={(event) => update("identityNumber", event.target.value)}
                placeholder="Ex: DH-23434-LS"
              />
            </Field>
          </div>
        </div>

        {/* Images */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm">
            <h2 className="font-playfair text-xl text-[#831843]">
              Identity Image
            </h2>
            <p className="mt-1 text-[11px] text-[#9d6b82]">Recommended ratio 190 × 120</p>

            <div className="mt-3 flex flex-wrap items-start gap-4">
              <div className="grid h-[120px] w-[190px] place-items-center overflow-hidden rounded-xl border border-dashed border-pink-200 bg-pink-50/60">
                {identityPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={identityPreview}
                    alt="Identity preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-xs text-[#c9a6b4]">No image selected</span>
                )}
              </div>

              <input
                key={`identity-${formKey}`}
                type="file"
                accept="image/*"
                onChange={(event) =>
                  pickImage(event, setIdentityFile, setIdentityPreview)
                }
                className="block w-full max-w-[220px] text-xs text-[#7c4a5e] file:mr-3 file:rounded-lg file:border-0 file:bg-pink-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#831843]"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm">
            <h2 className="font-playfair text-xl text-[#831843]">
              Deliveryman Image
            </h2>
            <p className="mt-1 text-[11px] text-[#9d6b82]">Recommended ratio 1 : 1</p>

            <div className="mt-3 flex flex-wrap items-start gap-4">
              <div className="grid h-[120px] w-[120px] place-items-center overflow-hidden rounded-xl border border-dashed border-pink-200 bg-pink-50/60">
                {photoPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photoPreview}
                    alt="Deliveryman preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-xs text-[#c9a6b4]">No image selected</span>
                )}
              </div>

              <input
                key={`photo-${formKey}`}
                type="file"
                accept="image/*"
                onChange={(event) =>
                  pickImage(event, setPhotoFile, setPhotoPreview)
                }
                className="block w-full max-w-[220px] text-xs text-[#7c4a5e] file:mr-3 file:rounded-lg file:border-0 file:bg-pink-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#831843]"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-pink-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-pink-700 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Delivery Man"}
          </button>
          <Link
            href="/admin/deliverymen"
            className="rounded-xl border border-pink-200 bg-white px-5 py-2.5 text-sm font-semibold text-[#831843] transition hover:bg-pink-50"
          >
            Cancel
          </Link>
        </div>
      </form>
    </section>
  );
}

function Field({ label, required, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-[#7c4a5e]">
        {label}
        {required ? <span className="text-rose-500"> *</span> : null}
      </span>
      {children}
    </label>
  );
}
