"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function displayName(item) {
  const name = `${item.firstName || ""} ${item.lastName || ""}`.trim();
  return name || "Unnamed";
}

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [deletingId, setDeletingId] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/employees", { cache: "no-store" });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);

      const data = await res.json();
      setEmployees(Array.isArray(data) ? data : []);
      setError("");
    } catch {
      setError("Could not load employees. Please refresh the page.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return employees;

    return employees.filter((item) => {
      const name = displayName(item).toLowerCase();
      const email = (item.email || "").toLowerCase();
      const role = (item.roleName || "").toLowerCase();
      return name.includes(q) || email.includes(q) || role.includes(q);
    });
  }, [employees, query]);

  async function remove(item) {
    const ok = window.confirm(
      `Delete ${displayName(item)}? This action cannot be undone.`
    );
    if (!ok) return;

    setDeletingId(item.id);
    setError("");
    try {
      const res = await fetch(`/api/admin/employees/${item.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Could not delete the employee.");
      }
      setEmployees((prev) => prev.filter((row) => row.id !== item.id));
    } catch (err) {
      setError(err.message || "Could not delete the employee.");
    } finally {
      setDeletingId("");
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
            Employees List
          </h1>
          <p className="mt-1 text-sm text-[#9d6b82]">
            Manage store employees and assign roles created in Employee Roles.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/employee-roles"
            className="admin-glass-pill px-4 py-2 text-sm font-semibold text-[#831843]"
          >
            Manage Employee Roles
          </Link>
          <Link
            href="/admin/employees/add"
            className="admin-glass-button px-4 py-2 text-sm font-semibold"
          >
            Add New
          </Link>
        </div>
      </header>

      {error ? (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="admin-glass-card p-12 text-center text-sm text-[#9d6b82]">
          Loading employees...
        </div>
      ) : employees.length === 0 ? (
        <div className="admin-glass-card p-12 text-center">
          <p className="text-sm font-medium text-[#831843]">
            No employees added yet
          </p>
          <p className="mt-1 text-xs text-[#9d6b82]">
            <Link
              href="/admin/employees/add"
              className="font-semibold text-pink-600 underline-offset-2 hover:underline"
            >
              Add your first employee
            </Link>{" "}
            or configure roles in{" "}
            <Link
              href="/admin/employee-roles"
              className="font-semibold text-pink-600 underline-offset-2 hover:underline"
            >
              Employee Roles
            </Link>
            .
          </p>
        </div>
      ) : (
        <div className="admin-glass-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/60 p-4">
            <p className="text-sm font-medium text-[#831843]">
              {filtered.length} of {employees.length} employees
            </p>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, email or role"
              className="admin-glass-input w-full max-w-xs px-3.5 py-2 text-sm text-[#3f1d2e] outline-none"
            />
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-white/60 bg-white/40 text-xs uppercase tracking-wide text-[#831843]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Phone</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Added</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/50">
                {filtered.map((item) => (
                  <tr key={item.id} className="text-[#3f1d2e] transition hover:bg-white/35">
                    <td className="px-4 py-3 font-medium">{displayName(item)}</td>
                    <td className="px-4 py-3 text-[#7c4a5e]">{item.email || "—"}</td>
                    <td className="px-4 py-3 text-[#7c4a5e]">{item.phone || "—"}</td>
                    <td className="px-4 py-3 text-[#7c4a5e]">
                      {item.roleName || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          item.status === "Active"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {item.status || "Active"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#7c4a5e]">
                      {formatDate(item.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => remove(item)}
                        disabled={deletingId === item.id}
                        className="admin-glass-pill rounded-lg px-3 py-1 text-xs font-semibold text-rose-600 disabled:opacity-50"
                      >
                        {deletingId === item.id ? "Deleting..." : "Delete"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="divide-y divide-white/50 md:hidden">
            {filtered.map((item) => (
              <div key={item.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#831843]">
                      {displayName(item)}
                    </p>
                    <p className="mt-0.5 break-all text-xs text-[#9d6b82]">
                      {item.email || "—"}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
                      item.status === "Active"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    {item.status || "Active"}
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-[#9d6b82]">Phone</dt>
                    <dd className="mt-0.5 break-all text-[#3f1d2e]">
                      {item.phone || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#9d6b82]">Role</dt>
                    <dd className="mt-0.5 text-[#3f1d2e]">
                      {item.roleName || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#9d6b82]">Added</dt>
                    <dd className="mt-0.5 text-[#3f1d2e]">
                      {formatDate(item.createdAt)}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => remove(item)}
                    disabled={deletingId === item.id}
                    className="flex-1 rounded-lg border border-white/70 bg-white/70 px-3 py-2 text-center text-xs font-semibold text-rose-600 transition hover:bg-white disabled:opacity-50"
                  >
                    {deletingId === item.id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filtered.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#9d6b82]">
              No employees match your search.
            </p>
          ) : null}
        </div>
      )}
    </section>
  );
}
