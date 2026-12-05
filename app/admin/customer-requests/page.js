"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Mail, MessageSquare, Phone, RefreshCw, Search, Trash2, X } from "lucide-react";

const STATUS_BADGE = {
  New: "bg-pink-100 text-[#9d174d] border-pink-200",
  "In Progress": "bg-amber-100 text-amber-800 border-amber-200",
  Resolved: "bg-emerald-100 text-emerald-800 border-emerald-200",
};

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function CustomerRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [refreshKey, setRefreshKey] = useState(0);

  // Modal state
  const [selected, setSelected] = useState(null);
  const [editStatus, setEditStatus] = useState("New");
  const [editNote, setEditNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const res = await fetch("/api/admin/contact-requests", {
          cache: "no-store",
        });
        if (!active) return;

        if (res.status === 401) {
          setError("Session expired. Please log in again.");
          return;
        }
        if (!res.ok) throw new Error("Load failed");
        const data = await res.json();
        if (!active) return;
        setRequests(Array.isArray(data) ? data : []);
        setError("");
      } catch {
        if (active) {
          setError(
            "Unable to load customer requests. Please check server connection."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const refreshRequests = useCallback(() => {
    setLoading(true);
    setRefreshKey((k) => k + 1);
  }, []);

  const stats = useMemo(() => {
    return [
      {
        label: "Total Requests",
        value: requests.length,
        cls: "border-pink-100 bg-pink-50/40",
      },
      {
        label: "New",
        value: requests.filter((r) => r.status === "New").length,
        cls: "border-pink-200 bg-pink-50/70",
      },
      {
        label: "In Progress",
        value: requests.filter((r) => r.status === "In Progress").length,
        cls: "border-amber-100 bg-amber-50/50",
      },
      {
        label: "Resolved",
        value: requests.filter((r) => r.status === "Resolved").length,
        cls: "border-emerald-100 bg-emerald-50/50",
      },
    ];
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((item) => {
      const matchesStatus =
        statusFilter === "all" || item.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        (item.name || "").toLowerCase().includes(q) ||
        (item.email || "").toLowerCase().includes(q) ||
        (item.phone || "").toLowerCase().includes(q) ||
        (item.subject || "").toLowerCase().includes(q) ||
        (item.message || "").toLowerCase().includes(q)
      );
    });
  }, [requests, searchQuery, statusFilter]);

  function openDetail(item) {
    setSelected(item);
    setEditStatus(item.status || "New");
    setEditNote(item.adminNote || "");
  }

  async function handleSaveUpdate(e) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/contact-requests/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: editStatus, adminNote: editNote }),
      });
      if (!res.ok) throw new Error("Update failed");
      const updated = await res.json();
      setRequests((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setSelected(updated);
    } catch {
      setError("Failed to update request status.");
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickStatus(id, status) {
    try {
      const res = await fetch(`/api/admin/contact-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Update failed");
      const updated = await res.json();
      setRequests((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      if (selected?.id === updated.id) {
        setSelected(updated);
        setEditStatus(updated.status);
      }
    } catch {
      setError("Failed to update status.");
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this customer request permanently?")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/contact-requests/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setRequests((prev) => prev.filter((item) => item.id !== id));
      if (selected?.id === id) setSelected(null);
    } catch {
      setError("Unable to delete request.");
    } finally {
      setDeletingId("");
    }
  }

  return (
    <section className="min-w-0 flex-1">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-pink-600">
            Customer Support
          </p>
          <h1 className="font-playfair text-3xl text-[#831843] sm:text-4xl">
            Customer Requests
          </h1>
          <p className="mt-1 text-sm text-[#9d6b82]">
            Messages submitted by customers through the storefront Contact Us form.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={refreshRequests}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-xl border border-pink-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#831843] shadow-sm transition hover:bg-pink-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <span className="rounded-xl border border-pink-100 bg-white px-4 py-2 text-xs font-semibold text-[#831843] shadow-sm">
            {filteredRequests.length} Requests
          </span>
        </div>
      </header>

      {/* Summary Cards */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <article
            key={stat.label}
            className={`rounded-2xl border bg-white p-5 shadow-sm ${stat.cls}`}
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-[#7c4a5e]">
              {stat.label}
            </p>
            {loading ? (
              <div className="mt-3 h-8 w-14 animate-pulse rounded-lg bg-pink-100" />
            ) : (
              <p className="mt-2 font-playfair text-3xl font-bold text-[#831843]">
                {stat.value}
              </p>
            )}
          </article>
        ))}
      </div>

      {/* Search & Status Filter */}
      <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-pink-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9d6b82]" />
          <input
            type="text"
            placeholder="Search by name, email, phone, subject, or message..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-pink-100 bg-[#fdf2f8]/40 py-2.5 pl-10 pr-4 text-sm text-[#3f1d2e] outline-none transition focus:border-pink-300 focus:bg-white focus:ring-2 focus:ring-pink-100"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-pink-100 bg-white px-3.5 py-2.5 text-sm font-medium text-[#831843] outline-none transition focus:border-pink-300"
        >
          <option value="all">All Statuses</option>
          <option value="New">New</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
        </select>
      </div>

      {error ? (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {/* Requests Table */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-2xl border border-pink-100 bg-white/80"
            />
          ))}
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="rounded-2xl border border-pink-100 bg-white px-6 py-16 text-center shadow-sm">
          <MessageSquare className="mx-auto h-10 w-10 text-pink-300" />
          <h2 className="mt-3 font-playfair text-xl text-[#831843]">
            No Customer Requests Found
          </h2>
          <p className="mt-1 text-sm text-[#9d6b82]">
            When customers submit the Contact Us form, their inquiries will appear here.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-pink-100 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-pink-100 bg-[#fdf2f8]/70 text-xs uppercase tracking-wider text-[#7c4a5e]">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Customer</th>
                  <th className="px-5 py-3.5 font-semibold">Phone</th>
                  <th className="px-5 py-3.5 font-semibold">Subject & Message</th>
                  <th className="px-5 py-3.5 font-semibold">Submitted</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pink-50">
                {filteredRequests.map((item) => (
                  <tr
                    key={item.id}
                    className="transition hover:bg-pink-50/30"
                  >
                    <td className="px-5 py-4 align-top">
                      <p className="font-semibold text-[#3f1d2e]">{item.name}</p>
                      <p className="mt-0.5 text-xs text-[#9d6b82]">{item.email}</p>
                    </td>
                    <td className="px-5 py-4 align-top text-xs text-[#5d3347]">
                      {item.phone}
                    </td>
                    <td className="max-w-xs px-5 py-4 align-top">
                      <p className="font-medium text-[#3f1d2e]">{item.subject}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-[#7c4a5e]">
                        {item.message}
                      </p>
                    </td>
                    <td className="px-5 py-4 align-top text-xs text-[#7c4a5e]">
                      {formatDate(item.createdAt)}
                    </td>
                    <td className="px-5 py-4 align-top">
                      <select
                        value={item.status || "New"}
                        onChange={(e) => handleQuickStatus(item.id, e.target.value)}
                        aria-label={`Status for ${item.name}`}
                        className={`rounded-full border px-2.5 py-1 text-xs font-semibold outline-none ${
                          STATUS_BADGE[item.status] || STATUS_BADGE.New
                        }`}
                      >
                        <option value="New">New</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </td>
                    <td className="px-5 py-4 align-top text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openDetail(item)}
                          className="rounded-lg border border-pink-200 px-3 py-1.5 text-xs font-semibold text-[#831843] transition hover:bg-pink-50"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          disabled={deletingId === item.id}
                          aria-label="Delete request"
                          className="rounded-lg border border-red-100 p-1.5 text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selected ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-pink-100 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-pink-100 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-pink-600">
                  Customer Request Details
                </p>
                <h2 className="mt-1 font-playfair text-2xl text-[#831843]">
                  {selected.subject}
                </h2>
                <p className="mt-0.5 text-xs text-[#9d6b82]">
                  Submitted {formatDate(selected.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-[#9d6b82] transition hover:bg-pink-50 hover:text-[#831843]"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid gap-3 rounded-xl bg-[#fdf2f8]/60 p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-[#9d6b82]">Customer Name</p>
                <p className="font-semibold text-[#3f1d2e]">{selected.name}</p>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-pink-500" />
                <a
                  href={`mailto:${selected.email}`}
                  className="truncate text-[#831843] underline"
                >
                  {selected.email}
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-pink-500" />
                <span className="text-[#3f1d2e]">{selected.phone}</span>
              </div>
            </div>

            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7c4a5e]">
                Message
              </p>
              <div className="mt-1.5 whitespace-pre-wrap rounded-xl border border-pink-100 bg-white p-4 text-sm leading-6 text-[#3f1d2e]">
                {selected.message}
              </div>
            </div>

            <form onSubmit={handleSaveUpdate} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#7c4a5e]">
                  Request Status
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-pink-100 bg-white px-3 py-2 text-sm text-[#3f1d2e] outline-none focus:border-pink-300"
                >
                  <option value="New">New</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#7c4a5e]">
                  Internal Admin Note
                </label>
                <textarea
                  rows={3}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Optional internal note on how this request was handled..."
                  className="mt-1.5 w-full rounded-xl border border-pink-100 bg-white px-3 py-2 text-sm text-[#3f1d2e] outline-none focus:border-pink-300"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleDelete(selected.id)}
                  className="rounded-xl border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                >
                  Delete Request
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="rounded-xl border border-pink-200 px-4 py-2 text-xs font-semibold text-[#831843] transition hover:bg-pink-50"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-pink-600 px-5 py-2 text-xs font-semibold text-white transition hover:bg-pink-700 disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save Update"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </section>
  );
}
