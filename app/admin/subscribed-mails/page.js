"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Copy, Mail, RefreshCw, Search, Trash2 } from "lucide-react";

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

export default function SubscribedMailsPage() {
  const [subscribers, setSubscribers] = useState([]);
  const [recentCount, setRecentCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const res = await fetch("/api/admin/subscribed-mails", {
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
        const list = Array.isArray(data) ? data : [];
        const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
        setSubscribers(list);
        setRecentCount(
          list.filter((s) => new Date(s.createdAt).getTime() >= cutoff).length
        );
        setError("");
      } catch {
        if (active) {
          setError(
            "Unable to load subscribed mail list. Please check server connection."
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

  const refreshSubscribers = useCallback(() => {
    setLoading(true);
    setRefreshKey((k) => k + 1);
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return subscribers;
    return subscribers.filter((item) =>
      (item.email || "").toLowerCase().includes(q)
    );
  }, [subscribers, searchQuery]);

  const stats = useMemo(() => {
    return [
      {
        label: "Total Subscribed Emails",
        value: subscribers.length,
        cls: "border-pink-100 bg-pink-50/40",
      },
      {
        label: "Active Subscribers",
        value: subscribers.filter((s) => s.status === "Subscribed").length,
        cls: "border-emerald-100 bg-emerald-50/50",
      },
      {
        label: "Joined Last 30 Days",
        value: recentCount,
        cls: "border-purple-100 bg-purple-50/50",
      },
    ];
  }, [subscribers, recentCount]);

  async function handleCopyAll() {
    if (!filtered.length) return;
    try {
      await navigator.clipboard.writeText(
        filtered.map((item) => item.email).join(", ")
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("Unable to copy emails to clipboard.");
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Remove this email from the subscribed mail list?")) {
      return;
    }
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/subscribed-mails/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setSubscribers((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setError("Unable to remove subscriber.");
    } finally {
      setDeletingId("");
    }
  }

  return (
    <section className="min-w-0 flex-1">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-pink-600">
            Marketing & Updates
          </p>
          <h1 className="font-playfair text-3xl text-[#831843] sm:text-4xl">
            Subscribed Mail List
          </h1>
          <p className="mt-1 text-sm text-[#9d6b82]">
            Customer email addresses subscribed from the storefront footer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleCopyAll}
            disabled={!filtered.length}
            className="admin-glass-pill flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#831843] disabled:opacity-50"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy All Emails
              </>
            )}
          </button>

          <button
            type="button"
            onClick={refreshSubscribers}
            disabled={loading}
            className="admin-glass-pill flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#831843] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </header>

      {/* Summary Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <article
            key={stat.label}
            className="admin-glass-card p-5"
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

      {/* Search */}
      <div className="admin-glass-card mb-6 p-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9d6b82]" />
          <input
            type="text"
            placeholder="Search subscribed email address..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="admin-glass-input w-full py-2.5 pl-10 pr-4 text-sm text-[#3f1d2e] outline-none"
          />
        </div>
      </div>

      {error ? (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {/* Subscribers Table */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="admin-glass-card h-14 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="admin-glass-card px-6 py-16 text-center">
          <Mail className="mx-auto h-10 w-10 text-pink-300" />
          <h2 className="mt-3 font-playfair text-xl text-[#831843]">
            No Subscribed Emails Yet
          </h2>
          <p className="mt-1 text-sm text-[#9d6b82]">
            Emails entered in the landing page footer subscription box will appear here.
          </p>
        </div>
      ) : (
        <div className="admin-glass-card overflow-hidden">
          <div className="hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="border-b border-white/60 bg-white/40 text-xs uppercase tracking-wider text-[#7c4a5e]">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">#</th>
                    <th className="px-5 py-3.5 font-semibold">Email Address</th>
                    <th className="px-5 py-3.5 font-semibold">Source</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 font-semibold">Subscribed On</th>
                    <th className="px-5 py-3.5 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/50">
                  {filtered.map((item, idx) => (
                    <tr key={item.id} className="transition hover:bg-white/35">
                      <td className="px-5 py-3.5 text-xs text-[#9d6b82]">
                        {idx + 1}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-[#3f1d2e]">
                        <a
                          href={`mailto:${item.email}`}
                          className="hover:text-[#831843] hover:underline"
                        >
                          {item.email}
                        </a>
                      </td>
                      <td className="px-5 py-3.5 text-xs uppercase tracking-wider text-[#7c4a5e]">
                        {item.source || "footer"}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          {item.status || "Subscribed"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#7c4a5e]">
                        {formatDate(item.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          disabled={deletingId === item.id}
                          aria-label={`Remove ${item.email}`}
                          className="admin-glass-pill inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-red-600 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile cards */}
          <div className="divide-y divide-white/50 md:hidden">
            {filtered.map((item, idx) => (
              <div key={item.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <a
                      href={`mailto:${item.email}`}
                      className="block break-all text-sm font-semibold text-[#831843] hover:underline"
                    >
                      {item.email}
                    </a>
                    <p className="mt-0.5 truncate text-xs text-[#9d6b82]">
                      #{idx + 1} · {item.source || "footer"}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    {item.status || "Subscribed"}
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-[#9d6b82]">Subscribed On</dt>
                    <dd className="mt-0.5 text-[#3f1d2e]">
                      {formatDate(item.createdAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#9d6b82]">Source</dt>
                    <dd className="mt-0.5 uppercase tracking-wider text-[#3f1d2e]">
                      {item.source || "footer"}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    disabled={deletingId === item.id}
                    aria-label={`Remove ${item.email}`}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-white/70 bg-white/70 px-3 py-2 text-center text-xs font-semibold text-red-600 transition hover:bg-white disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {deletingId === item.id ? "Removing..." : "Remove"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
