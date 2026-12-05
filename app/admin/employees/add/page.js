"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  roleId: "",
  status: "Active",
};

const inputClass =
  "w-full rounded-xl border border-pink-100 bg-white px-3 py-2 text-sm text-[#3f1d2e] outline-none transition focus:border-pink-300 focus:ring-2 focus:ring-pink-100";

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function AddEmployeePage() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [roles, setRoles] = useState([]);
  const [loadingRoles, setLoadingRoles] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const res = await fetch("/api/admin/employee-roles", { cache: "no-store" });
        const data = await res.json().catch(() => null);

        if (!active || !res.ok) return;

        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.roles)
          ? data.roles
          : [];

        setRoles(list);
      } catch {
        if (active) {
          setRoles([]);
        }
      } finally {
        if (active) {
          setLoadingRoles(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (error) setError("");
  }

  function handleReset() {
    setForm(EMPTY_FORM);
    setError("");
    setSuccess("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const cleanFirstName = form.firstName.trim();
    const cleanLastName = form.lastName.trim();
    const cleanEmail = form.email.trim().toLowerCase();
    const cleanPhone = form.phone.trim();

    if (!cleanFirstName) {
      setError("First name is required.");
      return;
    }
    if (!cleanEmail) {
      setError("Email is required.");
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!form.roleId) {
      setError("Please select an employee role.");
      return;
    }

    const payload = {
      firstName: cleanFirstName,
      lastName: cleanLastName,
      email: cleanEmail,
      phone: cleanPhone,
      roleId: form.roleId,
      status: form.status,
    };

    setSaving(true);
    try {
      const res = await fetch("/api/admin/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || data.message || "Could not add employee.");
      }

      const addedName =
        data?.firstName || data?.employee?.firstName || cleanFirstName;

      setForm(EMPTY_FORM);
      setSuccess(`${addedName} was added to Employees List.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="min-w-0 flex-1">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-pink-600">
            Employee Section
          </p>
          <h1 className="font-playfair text-3xl text-[#831843] sm:text-4xl">
            Add New Employee
          </h1>
          <p className="mt-1 text-sm text-[#9d6b82]">
            Create an employee profile and assign an existing role.
          </p>
        </div>

        <Link
          href="/admin/employees"
          className="rounded-xl border border-pink-200 bg-white px-4 py-2 text-sm font-semibold text-[#831843] shadow-sm transition hover:bg-pink-50"
        >
          Employees List
        </Link>
      </header>

      {success ? (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}{" "}
          <Link href="/admin/employees" className="font-semibold underline">
            View List
          </Link>
        </div>
      ) : null}

      {error ? (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border border-pink-100 bg-white p-6 shadow-sm"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="firstName"
              className="mb-1 block text-xs font-semibold text-[#7c4a5e]"
            >
              First Name *
            </label>
            <input
              id="firstName"
              name="firstName"
              value={form.firstName}
              onChange={(e) => updateField("firstName", e.target.value)}
              placeholder="e.g. Ali"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="lastName"
              className="mb-1 block text-xs font-semibold text-[#7c4a5e]"
            >
              Last Name
            </label>
            <input
              id="lastName"
              name="lastName"
              value={form.lastName}
              onChange={(e) => updateField("lastName", e.target.value)}
              placeholder="e.g. Khan"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-1 block text-xs font-semibold text-[#7c4a5e]"
            >
              Email *
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              placeholder="ali@storelo.com"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="phone"
              className="mb-1 block text-xs font-semibold text-[#7c4a5e]"
            >
              Phone
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              value={form.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              placeholder="0300-1234567"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="roleId"
              className="mb-1 block text-xs font-semibold text-[#7c4a5e]"
            >
              Role *
            </label>
            <select
              id="roleId"
              name="roleId"
              value={form.roleId}
              disabled={loadingRoles}
              onChange={(e) => updateField("roleId", e.target.value)}
              className={inputClass}
            >
              <option value="">
                {loadingRoles ? "Loading roles..." : "Select Role"}
              </option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="status"
              className="mb-1 block text-xs font-semibold text-[#7c4a5e]"
            >
              Status
            </label>
            <select
              id="status"
              name="status"
              value={form.status}
              onChange={(e) => updateField("status", e.target.value)}
              className={inputClass}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="submit"
            disabled={saving || loadingRoles}
            className="rounded-xl bg-pink-600 px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-pink-700 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Add Employee"}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleReset}
            className="rounded-xl border border-pink-200 bg-white px-5 py-2 text-sm font-medium text-[#831843] transition hover:bg-pink-50 disabled:opacity-50"
          >
            Reset
          </button>
        </div>
      </form>
    </section>
  );
}