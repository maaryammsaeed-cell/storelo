"use client";

import { useCallback, useEffect, useState } from "react";

const ALL_PERMISSIONS = [
  { key: "products", label: "Products" },
  { key: "orders", label: "Orders" },
  { key: "customers", label: "Customers" },
  { key: "employees", label: "Employees" },
  { key: "inventory", label: "Inventory" },
  { key: "settings", label: "Store Setup" },
  { key: "notifications", label: "Notifications" },
  { key: "pos", label: "POS" },
  { key: "campaigns", label: "Campaigns" },
  { key: "reviews", label: "Reviews" },
  { key: "myShop", label: "My Shop" },
  { key: "chat", label: "Chat" },
];

function buildDefaultPermissions(defaultValue = false) {
  return Object.fromEntries(ALL_PERMISSIONS.map((p) => [p.key, defaultValue]));
}

function createEmptyForm() {
  return {
    name: "",
    permissions: buildDefaultPermissions(false),
  };
}

const inputClass =
  "w-full rounded-xl border border-pink-100 bg-white px-3 py-2 text-sm text-[#3f1d2e] outline-none transition focus:border-pink-300 focus:ring-2 focus:ring-pink-100";

async function fetchRolesList() {
  const res = await fetch("/api/admin/employee-roles", { cache: "no-store" });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Could not load roles.");
  }
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

export default function EmployeeRolesPage() {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [formOpen, setFormOpen] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(createEmptyForm);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const list = await fetchRolesList();
      setRoles(list);
      setError("");
    } catch (err) {
      setError(err.message || "Could not load roles.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const list = await fetchRolesList();
        if (!active) return;
        setRoles(list);
        setError("");
      } catch (err) {
        if (!active) return;
        setError(err.message || "Could not load roles.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(t);
  }, [message]);

  function openAdd() {
    setEditingId(null);
    setForm(createEmptyForm());
    setFormError("");
    setFormOpen(true);
  }

  function openEdit(role) {
    setEditingId(role.id);
    setForm({
      name: role.name,
      permissions: {
        ...buildDefaultPermissions(false),
        ...role.permissions,
      },
    });
    setFormError("");
    setFormOpen(true);
  }

  function closeForm() {
    setEditingId(null);
     setForm(createEmptyForm());
    setFormError("");
  }

  function togglePermission(key) {
    setForm((prev) => ({
      ...prev,
      permissions: { ...prev.permissions, [key]: !prev.permissions[key] },
    }));
  }

  function selectAll() {
    setForm((prev) => ({
      ...prev,
      permissions: buildDefaultPermissions(true),
    }));
  }

  function resetPermissions() {
    setForm((prev) => ({
      ...prev,
      permissions: buildDefaultPermissions(false),
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    if (!form.name.trim()) {
      setFormError("Role name is required.");
      return;
    }

    setSaving(true);
    try {
      const url = editingId
        ? `/api/admin/employee-roles/${editingId}`
        : "/api/admin/employee-roles";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name.trim(), permissions: form.permissions }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not save role.");

      await load();
      closeForm();
      setMessage(editingId ? "Role updated successfully." : "New role created successfully.");
    } catch (err) {
      setFormError(err.message || "Could not save role.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteRole(role) {
    if (!window.confirm(`Delete role "${role.name}"?`)) return;
    setError("");
    try {
      const res = await fetch(`/api/admin/employee-roles/${role.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not delete role.");

      await load();
      setMessage(`Role "${role.name}" deleted.`);
    } catch (err) {
      setError(err.message || "Could not delete role.");
    }
  }

  return (
    <section className="min-w-0 flex-1">
      {/* Header */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-pink-600">
            Employee Section
          </p>
          <h1 className="font-playfair text-3xl text-[#831843] sm:text-4xl">
            Employee Roles
          </h1>
          <p className="mt-1 text-sm text-[#9d6b82]">
            Create custom roles and assign module permissions.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="rounded-xl bg-[#b37b95] px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-pink-700"
        >
          + Create Role
        </button>
      </header>

      {/* Notifications */}
      {message ? (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </div>
      ) : null}
      {error ? (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {/* Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="mb-6 rounded-2xl border border-pink-100 bg-white p-6 shadow-sm"
        >
          <h2 className="mb-5 font-playfair text-xl text-[#831843]">
            {editingId ? "Edit Role" : "Create New Role"}
          </h2>

          {/* Role Name */}
          <div className="mb-6">
            <label className="mb-1 block text-xs font-semibold text-[#7c4a5e]">
              Role Name *
            </label>
            <input
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Manager, Staff, Cashier"
              className={inputClass}
            />
          </div>

          {/* Permissions */}
          <div className="mb-6">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-[#831843]">
                Module Permissions
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={selectAll}
                  className="rounded-lg border border-pink-200 px-3 py-1 text-xs font-medium text-[#831843] transition hover:bg-pink-50"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={resetPermissions}
                  className="rounded-lg border border-pink-200 px-3 py-1 text-xs font-medium text-[#831843] transition hover:bg-pink-50"
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {ALL_PERMISSIONS.map(({ key, label }) => (
                <div
                  key={key}
                  onClick={() => togglePermission(key)}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 transition ${
                    form.permissions[key]
                      ? "border-pink-300 bg-pink-50"
                      : "border-pink-100 bg-white hover:bg-pink-50/40"
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                      form.permissions[key]
                        ? "border-pink-500 bg-pink-500"
                        : "border-pink-200 bg-white"
                    }`}
                  >
                    {form.permissions[key] ? (
                      <svg
                        viewBox="0 0 12 12"
                        className="h-3 w-3 text-white"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                      >
                        <path
                          d="M2 6l3 3 5-5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : null}
                  </span>
                  <span className="text-xs font-medium text-[#3f1d2e]">{label}</span>
                </div>
              ))}
            </div>
          </div>

          {formError ? (
            <p className="mb-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {formError}
            </p>
          ) : null}

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-pink-600 px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-pink-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : editingId ? "Update Role" : "Create Role"}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="rounded-xl border border-pink-200 bg-white px-5 py-2 text-sm font-medium text-[#831843] transition hover:bg-pink-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Roles List */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-pink-50" />
          ))}
        </div>
      ) : roles.length === 0 ? (
        <div className="rounded-2xl border border-pink-100 bg-white p-12 text-center shadow-sm">
          <p className="text-sm font-medium text-[#831843]">No roles created yet</p>
          <p className="mt-1 text-xs text-[#9d6b82]">
            Click &quot;Create Role&quot; to add your first role.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-pink-100 bg-white shadow-sm">
          <div className="border-b border-pink-100 px-4 py-3">
            <p className="text-sm font-semibold text-[#831843]">
              {roles.length} Role{roles.length !== 1 ? "s" : ""}
            </p>
          </div>
          <div className="divide-y divide-pink-50">
            {roles.map((role) => {
              const activePerms = ALL_PERMISSIONS.filter((p) => role.permissions?.[p.key]);
              return (
                <div
                  key={role.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 transition hover:bg-pink-50/30"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#831843]">{role.name}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {activePerms.length === 0 ? (
                        <span className="text-xs text-[#9d6b82]">No permissions assigned</span>
                      ) : (
                        activePerms.map((p) => (
                          <span
                            key={p.key}
                            className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-medium text-pink-700"
                          >
                            {p.label}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(role)}
                      className="rounded-lg border border-pink-200 px-3 py-1.5 text-xs font-medium text-[#831843] transition hover:bg-pink-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteRole(role)}
                      className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
