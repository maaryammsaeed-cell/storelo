"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";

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

export default function DeliverymanListPage() {
  const [deliverymen, setDeliverymen] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deletingId, setDeletingId] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/deliverymen", { cache: "no-store" });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);

      const data = await res.json();
      setDeliverymen(Array.isArray(data) ? data : []);
      setError("");
    } catch {
      setError("Could not load delivery men. Please refresh the page.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Mount par ek dafa data load karna maqsad hai.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const stats = useMemo(() => {
    const total = deliverymen.length;
    const active = deliverymen.filter((item) => item.status === "Active").length;
    return { total, active, inactive: total - active };
  }, [deliverymen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return deliverymen.filter((item) => {
      const name = displayName(item).toLowerCase();
      const email = (item.email || "").toLowerCase();
      const identityNumber = (item.identityNumber || "").toLowerCase();

      const matchesQuery =
        !q ||
        name.includes(q) ||
        email.includes(q) ||
        identityNumber.includes(q);

      const matchesStatus =
        statusFilter === "all" || item.status === statusFilter;

      return matchesQuery && matchesStatus;
    });
  }, [deliverymen, query, statusFilter]);

  async function remove(item) {
    const ok = window.confirm(
      `Delete ${displayName(item)}? This action cannot be undone.`
    );
    if (!ok) return;

    setDeletingId(item.id);
    setError("");
    try {
      const res = await fetch(`/api/admin/deliverymen/${item.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Could not delete the delivery man.");
      }
      setDeliverymen((prev) => prev.filter((row) => row.id !== item.id));
    } catch (err) {
      setError(err.message || "Could not delete the delivery man.");
    } finally {
      setDeletingId("");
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
            Deliverymen List
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#9d6b82]">
            View all delivery men, search by name, email, or identity number, and
            remove profiles you no longer need.
          </p>
        </div>

        <Link
          href="/admin/deliverymen/add"
          className="admin-glass-button px-4 py-2 text-sm font-medium"
        >
          + Add Delivery Man
        </Link>
      </header>

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </p>
      )}

      {/* Summary */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SummaryCard label="Total Delivery Men" value={stats.total} className="text-[#831843]" />
        <SummaryCard label="Active" value={stats.active} className="text-emerald-700" />
        <SummaryCard label="Inactive" value={stats.inactive} className="text-[#9d6b82]" />
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name, email, or identity number..."
          className="admin-glass-input w-full max-w-md px-3.5 py-2.5 text-sm text-[#3f1d2e] outline-none placeholder:text-[#9d6b82]/75"
        />
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="admin-glass-input px-3.5 py-2.5 text-sm text-[#3f1d2e] outline-none"
        >
          <option value="all">All statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {/* Table */}
      <div className="admin-glass-card overflow-hidden">
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-white/60 bg-white/40 text-[#831843]">
            <tr>
              <th className="px-4 py-3 font-medium">Delivery Man</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Identity</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Added</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#9d6b82]">
                  Loading delivery men...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#9d6b82]">
                  {deliverymen.length === 0
                    ? "No delivery men yet. Click “Add Delivery Man” to create the first profile."
                    : "No delivery men match your search."}
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id} className="border-t border-white/50 transition hover:bg-white/35">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {item.deliverymanImage ? (
                        <Image
                          src={item.deliverymanImage}
                          alt={displayName(item)}
                          width={40}
                          height={40}
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-pink-100 text-xs font-bold text-[#831843]">
                          {displayName(item).charAt(0).toUpperCase()}
                        </span>
                      )}
                      <div>
                        <p className="font-medium text-[#831843]">
                          {displayName(item)}
                        </p>
                        {item.phone ? (
                          <p className="text-xs text-[#9d6b82]">{item.phone}</p>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[#5b2b3d]">{item.email}</td>
                  <td className="px-4 py-3 text-[#5b2b3d]">
                    <p className="text-xs font-semibold text-[#7c4a5e]">
                      {item.identityType || "—"}
                    </p>
                    <p className="text-xs text-[#9d6b82]">
                      {item.identityNumber || "—"}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                        item.status === "Active"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {item.status || "Active"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#9d6b82]">
                    {formatDate(item.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => remove(item)}
                      disabled={deletingId === item.id}
                      className="admin-glass-pill px-3 py-1.5 text-xs font-medium text-rose-600 disabled:opacity-50"
                    >
                      {deletingId === item.id ? "Deleting..." : "Delete"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>

        {/* Mobile cards */}
        <div className="divide-y divide-white/50 md:hidden">
          {loading ? (
            <p className="px-4 py-10 text-center text-sm text-[#9d6b82]">
              Loading delivery men...
            </p>
          ) : filtered.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-[#9d6b82]">
              {deliverymen.length === 0
                ? "No delivery men yet. Click “Add Delivery Man” to create the first profile."
                : "No delivery men match your search."}
            </p>
          ) : (
            filtered.map((item) => (
              <div key={item.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#831843]">
                      {displayName(item)}
                    </p>
                    <p className="mt-0.5 break-all text-xs text-[#9d6b82]">
                      {item.email}
                    </p>
                    {item.phone ? (
                      <p className="mt-0.5 text-xs text-[#9d6b82]">
                        {item.phone}
                      </p>
                    ) : null}
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                      item.status === "Active"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.status || "Active"}
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-[#9d6b82]">Identity</dt>
                    <dd className="mt-0.5 text-[#3f1d2e]">
                      {item.identityType || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#9d6b82]">Number</dt>
                    <dd className="mt-0.5 break-all text-[#3f1d2e]">
                      {item.identityNumber || "—"}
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
            ))
          )}
        </div>
      </div>

      {!loading && filtered.length > 0 ? (
        <p className="mt-3 text-xs text-[#9d6b82]">
          Showing {filtered.length} of {deliverymen.length} delivery men.
        </p>
      ) : null}
    </section>
  );
}

function SummaryCard({ label, value, className }) {
  return (
    <div className="admin-glass-card p-4">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9d6b82]">
        {label}
      </p>
      <p className={`mt-1 font-playfair text-2xl font-bold ${className}`}>{value}</p>
    </div>
  );
}
