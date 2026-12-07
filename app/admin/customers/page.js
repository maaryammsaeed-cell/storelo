"use client";

import { useCurrency } from "@/lib/useCurrency";
import { formatPrice } from "@/lib/format";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";

export default function CustomersPage() {

  const currency = useCurrency();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [sortBy, setSortBy] = useState("orders-desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const itemsPerPage = 7;

  // Fetch customers from internal API
  const fetchCustomers = useCallback(async () => {
   
       try {
      const res = await fetch("/api/admin/customers", { cache: "no-store" });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);

      const data = await res.json();
      setCustomers(Array.isArray(data) ? data : []);
      setError("");
    } catch {
      setCustomers([]);
      setError("Could not load customers. Please check your database connection.");
    } finally {
      setLoading(false);
    }
    
  }, []);

  useEffect(() => {
    // Mount par ek dafa data load karna maqsad hai. Ye rule "await" ke baad wala
    // setState pehchan nahi pata, is liye sirf isi call par rule band hai.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchCustomers();
  }, [fetchCustomers]);

  // Compute 4 Summary Cards from customers API data
  const stats = useMemo(() => {
    const total = customers.length;
    const active = customers.filter((c) => c.status === "Active").length;
    const vip = customers.filter((c) => c.status === "VIP").length;
    const totalRevenue = customers.reduce((sum, c) => sum + (c.totalSpent || 0), 0);

    return [
      {
        title: "Total Customers",
        value: total,
        description: "Registered accounts in database",
        icon: UsersIcon,
        bgClass: "bg-pink-50/60 border-pink-100",
        iconClass: "text-pink-600 bg-pink-100/70",
      },
      {
        title: "Active Accounts",
        value: active,
        description: "Engaged shoppers this month",
        icon: CheckCircleIcon,
        bgClass: "bg-emerald-50/50 border-emerald-100",
        iconClass: "text-emerald-600 bg-emerald-100/70",
      },
      {
        title: "VIP Clients",
        value: vip,
        description: "High-value top tier buyers",
        icon: SparklesIcon,
        bgClass: "bg-purple-50/50 border-purple-100",
        iconClass: "text-purple-600 bg-purple-100/70",
      },
      {
        title: "Customer Lifetime Value",
        value: formatPrice(totalRevenue, currency),
        description: "Total revenue across all shoppers",
        icon: CurrencyDollarIcon,
        bgClass: "bg-amber-50/50 border-amber-100",
        iconClass: "text-amber-600 bg-amber-100/70",
      },
    ];
  }, [customers , currency]);

  // Filter & Sort customers
  const filteredCustomers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    let result = customers.filter((item) => {
      const name = `${item.name?.firstname || ""} ${item.name?.lastname || ""}`.toLowerCase();
      const email = (item.email || "").toLowerCase();
      const username = (item.username || "").toLowerCase();
      const city = (item.address?.city || "").toLowerCase();
      const matchesSearch = name.includes(q) || email.includes(q) || username.includes(q) || city.includes(q);

      const matchesStatus =
        selectedStatus === "all" ||
        item.status?.toLowerCase() === selectedStatus.toLowerCase();

      return matchesSearch && matchesStatus;
    });

    if (sortBy === "orders-desc") {
      result.sort((a, b) => (b.ordersCount || 0) - (a.ordersCount || 0));
    } else if (sortBy === "spend-desc") {
      result.sort((a, b) => (b.totalSpent || 0) - (a.totalSpent || 0));
    } else if (sortBy === "name-asc") {
      result.sort((a, b) =>
        `${a.name?.firstname}`.localeCompare(`${b.name?.firstname}`)
      );
    }

    return result;
  }, [customers, searchQuery, selectedStatus, sortBy]);

  // Filter badalne par page 1 se shuru — reset har onChange handler me hota hai.

  // Pagination calculation
  const totalPages = Math.ceil(filteredCustomers.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentItems = filteredCustomers.slice(startIndex, startIndex + itemsPerPage);

  return (
    <section className="min-w-0 flex-1">
      {/* Page Header */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-pink-600">
            Customer Relationships
          </p>
          <h1 className="font-playfair text-3xl text-[#831843] sm:text-4xl">
            Customers Directory
          </h1>
          <p className="mt-1 text-sm text-[#9d6b82]">
            View, search, and manage registered store customers and accounts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              fetchCustomers();
            }}
            disabled={loading}
            className="admin-glass-pill flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#831843] disabled:opacity-50"
            title="Refresh customer data"
          >
            <RefreshIcon className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>

          <span className="admin-glass-pill px-4 py-2 text-xs font-semibold text-[#831843]">
            {filteredCustomers.length} Customers Found
          </span>

          <Link
            href="/admin/customers/manage"
            className="admin-glass-button flex items-center gap-2 px-4 py-2 text-sm font-medium"
          >
            <PlusIcon className="h-4 w-4" />
            Manage Customers
          </Link>
        </div>
      </header>

      {/* 4 Summary Cards (Above Search Bar) */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <article
              key={stat.title}
              className="admin-glass-card p-5 transition duration-300 hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#7c4a5e]">
                  {stat.title}
                </p>
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.iconClass}`}>
                  <Icon className="h-5 w-5" />
                </span>
              </div>
              <div className="mt-3">
                {loading ? (
                  <div className="h-8 w-16 animate-pulse rounded-lg bg-pink-100" />
                ) : (
                  <p className="font-playfair text-3xl font-bold text-[#831843]">
                    {stat.value}
                  </p>
                )}
                <p className="mt-1 text-xs text-[#9d6b82]">{stat.description}</p>
              </div>
            </article>
          );
        })}
      </div>

      {/* Search & Filter Bar */}
      <div className="admin-glass-card mb-6 flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Search */}
        <div className="relative flex-1">
          <SearchIcon className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9d6b82]" />
          <input
            type="text"
            placeholder="Search customer by name, email, city..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="admin-glass-input w-full py-2.5 pl-10 pr-4 text-sm text-[#3f1d2e] outline-none"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Status Dropdown */}
          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              setCurrentPage(1);
            }}
            className="admin-glass-input px-3 py-2.5 text-sm font-medium text-[#831843] outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="Active">Active Only</option>
            <option value="VIP">VIP Only</option>
            <option value="Inactive">Inactive</option>
          </select>

          {/* Sort Dropdown */}
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setCurrentPage(1);
            }}
            className="admin-glass-input px-3 py-2.5 text-sm font-medium text-[#831843] outline-none"
          >
            <option value="orders-desc">Most Orders</option>
            <option value="spend-desc">Highest Spend</option>
            <option value="name-asc">Name (A-Z)</option>
          </select>
        </div>
      </div>

      {/* Customers Table */}
      {loading ? (
        /* Loading Skeletons */
        <div className="space-y-3">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="admin-glass-card h-16 animate-pulse p-4"
            />
          ))}
        </div>
           ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-8 text-center text-sm text-rose-700 backdrop-blur">
          {error}
        </div>
      ) : filteredCustomers.length === 0 ? (
        /* Empty State */
        <div className="admin-glass-card p-12 text-center">
          <p className="text-lg font-medium text-[#831843]">No customers found</p>
          <p className="mt-1 text-sm text-[#9d6b82]">
            Try clearing your search query or reset the status filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setSelectedStatus("all");
              setCurrentPage(1);
            }}
            className="admin-glass-button mt-4 px-4 py-2 text-sm font-medium"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        /* Detailed Table */
        <div className="admin-glass-card overflow-hidden">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/60 bg-white/40 text-xs font-semibold uppercase tracking-wider text-[#831843]">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Customer</th>
                  <th className="px-5 py-3.5 font-medium">Contact Details</th>
                  <th className="px-5 py-3.5 font-medium">Location</th>
                  <th className="px-5 py-3.5 font-medium">Orders & Spend</th>
                  <th className="px-5 py-3.5 font-medium">Status</th>
                  <th className="px-5 py-3.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {currentItems.map((cust) => {
                  const firstName = cust.name?.firstname || "User";
                  const lastName = cust.name?.lastname || "";
                  const fullName = `${firstName} ${lastName}`.trim();
                  const initials = `${firstName[0] || ""}${lastName[0] || ""}`.toUpperCase() || "CU";

                  return (
                    <tr
                      key={cust.id}
                      className="border-b border-white/50 last:border-0 transition hover:bg-white/35"
                    >
                      {/* Customer Profile */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-pink-100 to-pink-200 font-bold text-[#831843]">
                            {initials}
                          </div>
                          <div>
                            <p className="font-semibold capitalize text-[#831843]">
                              {fullName}
                            </p>
                            <p className="text-xs text-[#9d6b82]">@{cust.username || "shopper"}</p>
                          </div>
                        </div>
                      </td>

                      {/* Contact Details */}
                      <td className="px-5 py-3.5">
                        <p className="text-xs font-medium text-[#3f1d2e]">{cust.email}</p>
                        <p className="mt-0.5 text-xs text-[#9d6b82]">{cust.phone || "No phone"}</p>
                      </td>

                      {/* Location */}
                      <td className="px-5 py-3.5 capitalize text-[#5b2b3d]">
                        <p className="text-xs font-medium">{cust.address?.city || "Unknown City"}</p>
                        <p className="text-[11px] text-[#9d6b82]">{cust.address?.zipcode || "Postal Area"}</p>
                      </td>

                      {/* Orders & Spend */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="rounded-lg bg-pink-100/70 px-2 py-0.5 text-xs font-bold text-[#831843]">
                            {cust.ordersCount || 0} orders
                          </span>
                          <span className="text-xs font-semibold text-[#831843]">
                            {formatPrice(cust.totalSpent || 0, currency)}
                          </span>
                        </div>
                      </td>

                      {/* Status Badge */}
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            cust.status === "VIP"
                              ? "bg-purple-100 text-purple-800"
                              : cust.status === "Active"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              cust.status === "VIP"
                                ? "bg-purple-600"
                                : cust.status === "Active"
                                ? "bg-emerald-600"
                                : "bg-amber-500"
                            }`}
                          />
                          {cust.status || "Active"}
                        </span>
                      </td>

                      {/* Action Buttons */}
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedCustomer(cust)}
                            className="admin-glass-pill rounded-lg px-2.5 py-1 text-xs font-medium text-[#831843]"
                          >
                            Details
                          </button>
                          <Link
                            href="/admin/customers/manage"
                            className="admin-glass-pill rounded-lg px-2.5 py-1 text-xs font-medium text-[#831843]"
                          >
                            Manage
                          </Link>
                          <a
                            href={`mailto:${cust.email}`}
                            className="admin-glass-pill rounded-lg p-1.5 text-pink-700"
                            title="Send email"
                          >
                            <MailIcon className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="divide-y divide-white/50 md:hidden">
            {currentItems.map((cust) => {
              const firstName = cust.name?.firstname || "User";
              const lastName = cust.name?.lastname || "";
              const fullName = `${firstName} ${lastName}`.trim();

              return (
                <div key={cust.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold capitalize text-[#831843]">
                        {fullName}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[#9d6b82]">
                        @{cust.username || "shopper"}
                      </p>
                      <p className="mt-0.5 break-all text-xs text-[#9d6b82]">
                        {cust.email}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        cust.status === "VIP"
                          ? "bg-purple-100 text-purple-800"
                          : cust.status === "Active"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          cust.status === "VIP"
                            ? "bg-purple-600"
                            : cust.status === "Active"
                            ? "bg-emerald-600"
                            : "bg-amber-500"
                        }`}
                      />
                      {cust.status || "Active"}
                    </span>
                  </div>

                  <dl className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-[#9d6b82]">Phone</dt>
                      <dd className="mt-0.5 break-all text-[#3f1d2e]">
                        {cust.phone || "No phone"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#9d6b82]">Location</dt>
                      <dd className="mt-0.5 capitalize text-[#3f1d2e]">
                        {cust.address?.city || "Unknown City"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#9d6b82]">Orders</dt>
                      <dd className="mt-0.5 text-[#3f1d2e]">
                        {cust.ordersCount || 0} orders
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#9d6b82]">Total Spent</dt>
                      <dd className="mt-0.5 font-semibold text-[#3f1d2e]">
                        {formatPrice(cust.totalSpent || 0, currency)}
                      </dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedCustomer(cust)}
                      className="flex-1 rounded-lg border border-white/70 bg-white/70 px-3 py-2 text-center text-xs font-semibold text-[#831843] transition hover:bg-white"
                    >
                      Details
                    </button>
                    <Link
                      href="/admin/customers/manage"
                      className="flex-1 rounded-lg border border-white/70 bg-white/70 px-3 py-2 text-center text-xs font-semibold text-[#831843] transition hover:bg-white"
                    >
                      Manage
                    </Link>
                    <a
                      href={`mailto:${cust.email}`}
                      className="flex-1 rounded-lg border border-white/70 bg-white/70 px-3 py-2 text-center text-xs font-semibold text-[#831843] transition hover:bg-white"
                    >
                      Email
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Pagination Controls */}
      {filteredCustomers.length > itemsPerPage && (
        <div className="mt-8 flex items-center justify-between border-t border-white/60 pt-4 text-sm text-[#9d6b82]">
          <p>
            Showing {startIndex + 1} to{" "}
            {Math.min(startIndex + itemsPerPage, filteredCustomers.length)} of{" "}
            {filteredCustomers.length} customers
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              className="admin-glass-pill px-3 py-1.5 font-medium text-[#831843] disabled:opacity-40"
            >
              Previous
            </button>
            <span className="px-2 font-medium text-[#831843]">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              className="admin-glass-pill px-3 py-1.5 font-medium text-[#831843] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Customer Details Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="admin-glass-modal w-full max-w-md p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-100 font-bold text-[#831843]">
                  {`${selectedCustomer.name?.firstname?.[0] || ""}${selectedCustomer.name?.lastname?.[0] || ""}`.toUpperCase()}
                </div>
                <div>
                  <h3 className="font-playfair text-xl capitalize text-[#831843]">
                    {selectedCustomer.name?.firstname} {selectedCustomer.name?.lastname}
                  </h3>
                  <p className="text-xs text-[#9d6b82]">@{selectedCustomer.username}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="rounded-xl p-1.5 text-gray-400 hover:bg-pink-50 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <div className="mt-5 space-y-3 rounded-2xl bg-[#fdf2f8]/50 p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-[#9d6b82]">Email Address:</span>
                <span className="font-medium text-[#831843]">{selectedCustomer.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9d6b82]">Phone:</span>
                <span className="font-medium text-[#831843]">{selectedCustomer.phone || "N/A"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9d6b82]">Address:</span>
                <span className="capitalize font-medium text-[#831843]">
                  {selectedCustomer.address?.street}, {selectedCustomer.address?.city}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9d6b82]">Orders Placed:</span>
                <span className="font-bold text-[#831843]">{selectedCustomer.ordersCount} orders</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9d6b82]">Total Spending:</span>
                <span className="font-bold text-pink-600">{formatPrice(selectedCustomer.totalSpent || 0, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#9d6b82]">Status:</span>
                <span className="font-semibold text-emerald-700">{selectedCustomer.status}</span>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="admin-glass-pill px-4 py-2 text-xs font-semibold text-[#831843]"
              >
                Close
              </button>
              <a
                href={`mailto:${selectedCustomer.email}`}
                className="admin-glass-button px-4 py-2 text-xs font-semibold"
              >
                Send Message
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/* ---------------- Lightweight Inline Icons ---------------- */
function UsersIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function CheckCircleIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

function SparklesIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
    </svg>
  );
}

function CurrencyDollarIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <line x1="12" x2="12" y1="2" y2="22" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  );
}

function SearchIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function PlusIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  );
}

function RefreshIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.19" />
    </svg>
  );
}

function MailIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}
