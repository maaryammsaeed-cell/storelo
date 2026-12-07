"use client";

import { useCurrency } from "@/lib/useCurrency";
import { formatPrice } from "@/lib/format";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";

export default function OrdersPage() {
  const currency = useCurrency();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [sortBy, setSortBy] = useState("latest");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const itemsPerPage = 7;

  // Fetch orders from internal API
  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);

      const data = await res.json();
      setOrders(Array.isArray(data) ? data : []);
      setError("");
    } catch {
      setOrders([]);
      setError("Could not load orders. Please check your database connection.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Mount par ek dafa data load karna maqsad hai. Ye rule "await" ke baad wala
    // setState pehchan nahi pata, is liye sirf isi call par rule band hai.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchOrders();
  }, [fetchOrders]);

  // Compute 5 Summary Cards from orders API data
  const stats = useMemo(() => {
    const total = orders.length;
    const delivered = orders.filter((o) => o.status === "Delivered").length;
    const processing = orders.filter((o) => o.status === "Processing").length;
    const shipped = orders.filter((o) => o.status === "Shipped").length;
    const totalRevenue = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    return [
      {
        title: "Total Orders",
        value: total,
        description: "All customer purchases",
        icon: ShoppingBagIcon,
        bgClass: "bg-pink-50/60 border-pink-100",
        iconClass: "text-pink-600 bg-pink-100/70",
      },
      {
        title: "Delivered",
        value: delivered,
        description: "Completed shipments",
        icon: CheckCircleIcon,
        bgClass: "bg-emerald-50/50 border-emerald-100",
        iconClass: "text-emerald-600 bg-emerald-100/70",
      },
      {
        title: "Processing",
        value: processing,
        description: "Awaiting packaging",
        icon: ClockIcon,
        bgClass: "bg-amber-50/50 border-amber-100",
        iconClass: "text-amber-600 bg-amber-100/70",
      },
      {
        title: "Shipped",
        value: shipped,
        description: "In transit with courier",
        icon: TruckIcon,
        bgClass: "bg-blue-50/50 border-blue-100",
        iconClass: "text-blue-600 bg-blue-100/70",
      },
      {
        title: "Total Revenue",
        value: formatPrice(totalRevenue, currency),
        icon: DollarSignIcon,
        bgClass: "bg-purple-50/50 border-purple-100",
        iconClass: "text-purple-600 bg-purple-100/70",
      },
    ];
  }, [orders, currency]);

  // Filter & Sort orders
  const filteredOrders = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    let result = orders.filter((order) => {
      const orderNum = (order.orderNumber || "").toLowerCase();
      const customerName = (order.customer?.name || "").toLowerCase();
      const customerEmail = (order.customer?.email || "").toLowerCase();
      const items = (order.itemsSummary || "").toLowerCase();
      const matchesSearch =
        orderNum.includes(q) ||
        customerName.includes(q) ||
        customerEmail.includes(q) ||
        items.includes(q);

      const matchesStatus =
        selectedStatus === "all" ||
        order.status?.toLowerCase() === selectedStatus.toLowerCase();

      return matchesSearch && matchesStatus;
    });

    if (sortBy === "latest") {
      result.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
    } else if (sortBy === "amount-desc") {
      result.sort((a, b) => (b.totalAmount || 0) - (a.totalAmount || 0));
    } else if (sortBy === "amount-asc") {
      result.sort((a, b) => (a.totalAmount || 0) - (b.totalAmount || 0));
    }

    return result;
  }, [orders, searchQuery, selectedStatus, sortBy]);

  // Filter badalne par page 1 se shuru — reset har onChange handler me hota hai.

  // Pagination calculation
  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentItems = filteredOrders.slice(startIndex, startIndex + itemsPerPage);

  // Status badge styling helper
  const getStatusBadge = (status) => {
    switch (status) {
      case "Delivered":
        return {
          bg: "bg-emerald-100 text-emerald-800",
          dot: "bg-emerald-600",
        };
      case "Shipped":
        return {
          bg: "bg-blue-100 text-blue-800",
          dot: "bg-blue-600",
        };
      case "Processing":
        return {
          bg: "bg-amber-100 text-amber-800",
          dot: "bg-amber-500",
        };
      case "Cancelled":
        return {
          bg: "bg-rose-100 text-rose-800",
          dot: "bg-rose-500",
        };
      default:
        return {
          bg: "bg-gray-100 text-gray-800",
          dot: "bg-gray-500",
        };
    }
  };

  // Print sirf invoice slip — globals.css ka #print-area rule use hota hai
  function printSlip(order) {
    const previousTitle = document.title;
    document.title = `Invoice-${order.orderNumber}`;

    window.print();

    window.addEventListener(
      "afterprint",
      () => {
        document.title = previousTitle;
      },
      { once: true }
    );
  }

  return (
    <section className="min-w-0 flex-1">
      {/* Page Header */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-pink-600">
            Order Fulfillment
          </p>
          <h1 className="font-playfair text-3xl text-[#831843] sm:text-4xl">
            Orders Directory
          </h1>
          <p className="mt-1 text-sm text-[#9d6b82]">
            Track, fulfill, and monitor customer orders across all channels.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              fetchOrders();
            }}
            disabled={loading}
            className="admin-glass-pill flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#831843] disabled:opacity-50"
            title="Refresh order data"
          >
            <RefreshIcon className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>

          <span className="admin-glass-pill px-4 py-2 text-xs font-semibold text-[#831843]">
            {filteredOrders.length} Orders Found
          </span>

          <Link
            href="/admin/orders/manage"
            className="admin-glass-button flex items-center gap-2 px-4 py-2 text-sm font-medium"
          >
            <PlusIcon className="h-4 w-4" />
            Manage Orders
          </Link>
        </div>
      </header>

      {/* 5 Summary Cards (Above Search Bar) */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <article
              key={stat.title}
              className="admin-glass-card p-4.5 transition duration-300 hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#7c4a5e]">
                  {stat.title}
                </p>
                <span className={`flex h-8.5 w-8.5 items-center justify-center rounded-xl ${stat.iconClass}`}>
                  <Icon className="h-4.5 w-4.5" />
                </span>
              </div>
              <div className="mt-3">
                {loading ? (
                  <div className="h-7 w-16 animate-pulse rounded-lg bg-pink-100" />
                ) : (
                  <p className="font-playfair text-2xl font-bold text-[#831843]">
                    {stat.value}
                  </p>
                )}
                <p className="mt-1 text-[11px] text-[#9d6b82]">{stat.description}</p>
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
            placeholder="Search by order ID (ORD-9201), customer name, or item..."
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
            <option value="Delivered">Delivered</option>
            <option value="Shipped">Shipped</option>
            <option value="Processing">Processing</option>
            <option value="Cancelled">Cancelled</option>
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
            <option value="latest">Latest Date</option>
            <option value="amount-desc">Highest Amount</option>
            <option value="amount-asc">Lowest Amount</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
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
      ) : filteredOrders.length === 0 ? (
        /* Empty State */
        <div className="admin-glass-card p-12 text-center">
          <p className="text-lg font-medium text-[#831843]">No orders match your criteria</p>
          <p className="mt-1 text-sm text-[#9d6b82]">
            Try adjusting your search terms or clearing status filters.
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
        <>
        <div className="admin-glass-card hidden overflow-hidden md:block">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/60 bg-white/40 text-xs font-semibold uppercase tracking-wider text-[#831843]">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Order & Date</th>
                  <th className="px-5 py-3.5 font-medium">Customer</th>
                  <th className="px-5 py-3.5 font-medium">Package Items</th>
                  <th className="px-5 py-3.5 font-medium">Total & Payment</th>
                  <th className="px-5 py-3.5 font-medium">Status</th>
                  <th className="px-5 py-3.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {currentItems.map((order) => {
                  const badge = getStatusBadge(order.status);
                  const formattedDate = new Date(order.date).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  });

                  return (
                    <tr
                      key={order.id}
                      className="border-b border-white/50 last:border-0 transition hover:bg-white/35"
                    >
                      {/* Order & Date */}
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-[#831843]">{order.orderNumber}</p>
                        <p className="text-xs text-[#9d6b82]">{formattedDate}</p>
                      </td>

                      {/* Customer */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl bg-pink-100 font-bold text-xs text-[#831843]">
                            {order.customer?.avatar || "CU"}
                          </div>
                          <div>
                            <p className="font-semibold text-xs text-[#831843]">
                              {order.customer?.name}
                            </p>
                            <p className="text-[11px] text-[#9d6b82]">{order.customer?.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* Package Items */}
                      <td className="px-5 py-3.5">
                        <span className="rounded-lg bg-pink-100/60 px-2 py-0.5 text-xs font-semibold text-[#831843]">
                          {order.itemsCount || 1} {order.itemsCount === 1 ? "item" : "items"}
                        </span>
                        <p className="mt-1 line-clamp-1 max-w-[200px] text-xs text-[#5b2b3d]" title={order.itemsSummary}>
                          {order.itemsSummary}
                        </p>

                        <div className="mt-1 flex flex-wrap gap-1">
                          {order.hasPreorder ? (
                            <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
                              Preorder
                            </span>
                          ) : null}
                          {order.hasBackorder ? (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                              Backorder
                            </span>
                          ) : null}
                        </div>
                      </td>

                      {/* Total & Payment */}
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-[#831843]">
                          {formatPrice(order.totalAmount, currency)}
                        </p>
                        <div className="flex items-center gap-1.5 text-[11px] text-[#9d6b82]">
                          <span>{order.paymentMethod}</span>
                          <span>•</span>
                          <span className={order.paymentStatus === "Paid" ? "text-emerald-600 font-medium" : "text-rose-600 font-medium"}>
                            {order.paymentStatus}
                          </span>
                        </div>
                      </td>

                      {/* Status Badge */}
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.bg}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                          {order.status}
                        </span>
                      </td>

                      {/* Action Buttons */}
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="admin-glass-pill rounded-lg px-2.5 py-1 text-xs font-medium text-[#831843]"
                          >
                            Invoice
                          </button>
                          <Link
                            href="/admin/orders/manage"
                            className="admin-glass-pill rounded-lg px-2.5 py-1 text-xs font-medium text-[#831843]"
                          >
                            Manage
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile: order cards */}
        <div className="admin-glass-card divide-y divide-white/50 md:hidden">
          {currentItems.map((order) => {
            const badge = getStatusBadge(order.status);
            const formattedDate = new Date(order.date).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            });

            return (
              <div key={order.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-[#831843]">{order.orderNumber}</p>
                    <p className="text-[11px] text-[#9d6b82]">{formattedDate}</p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.bg}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                    {order.status}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pink-100 text-xs font-bold text-[#831843]">
                    {order.customer?.avatar || "CU"}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#831843]">
                      {order.customer?.name || "—"}
                    </p>
                    <p className="truncate text-[11px] text-[#9d6b82]">{order.customer?.email}</p>
                  </div>
                </div>

                <div className="rounded-xl bg-white/50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-pink-100/60 px-2 py-0.5 text-[11px] font-semibold text-[#831843]">
                      {order.itemsCount || 1} {order.itemsCount === 1 ? "item" : "items"}
                    </span>
                    <p className="font-bold text-[#831843]">
                      {formatPrice(order.totalAmount, currency)}
                    </p>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs text-[#5b2b3d]">
                    {order.itemsSummary}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[#9d6b82]">
                    <span>{order.paymentMethod}</span>
                    <span>•</span>
                    <span
                      className={
                        order.paymentStatus === "Paid"
                          ? "font-medium text-emerald-600"
                          : "font-medium text-rose-600"
                      }
                    >
                      {order.paymentStatus}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(order)}
                    className="flex-1 rounded-lg border border-white/70 bg-white/70 px-3 py-2 text-center text-xs font-semibold text-[#831843] transition hover:bg-white"
                  >
                    Invoice
                  </button>
                  <Link
                    href="/admin/orders/manage"
                    className="flex-1 rounded-lg border border-white/70 bg-white/70 px-3 py-2 text-center text-xs font-semibold text-[#831843] transition hover:bg-white"
                  >
                    Manage
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
        </>
      )}

      {/* Pagination Controls */}
      {filteredOrders.length > itemsPerPage && (
        <div className="mt-8 flex items-center justify-between border-t border-white/60 pt-4 text-sm text-[#9d6b82]">
          <p>
            Showing {startIndex + 1} to{" "}
            {Math.min(startIndex + itemsPerPage, filteredOrders.length)} of{" "}
            {filteredOrders.length} orders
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

      {/* Order Invoice Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div
            id="print-area"
            className="admin-glass-modal max-h-[85vh] w-full max-w-lg overflow-y-auto p-6"
          >
            <div className="flex items-start justify-between border-b border-white/60 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-pink-600">
                  Receipt & Slip
                </span>
                <h3 className="font-playfair text-2xl font-bold text-[#831843]">
                  {selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-[#9d6b82]">
                  Placed on {new Date(selectedOrder.date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="no-print rounded-xl p-1.5 text-gray-400 hover:bg-pink-50 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3 rounded-2xl bg-[#fdf2f8]/50 p-4 text-xs">
              <div className="flex items-start justify-between gap-4">
                <span className="shrink-0 text-[#9d6b82]">Customer:</span>
                <span className="min-w-0 break-words text-right font-semibold text-[#831843]">
                  {selectedOrder.customer?.name}
                </span>
              </div>
              <div className="flex items-start justify-between gap-4">
                <span className="shrink-0 text-[#9d6b82]">Email:</span>
                <span className="min-w-0 break-all text-right font-medium text-[#831843]">
                  {selectedOrder.customer?.email}
                </span>
              </div>
              <div>
                <span className="text-[#9d6b82]">Products Package:</span>
                {selectedOrder.items?.length ? (
                  <ul className="mt-1.5 space-y-1">
                    {selectedOrder.items.map((item, index) => (
                      <li
                        key={`${item.productId}-${index}`}
                        className="flex items-start justify-between gap-3"
                      >
                        <span className="min-w-0 break-words font-medium text-[#831843]">
                          {item.title}
                        </span>
                        <span className="shrink-0 font-semibold text-[#9d6b82]">
                          ×{item.quantity}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1.5 break-words font-medium text-[#831843]">
                    {selectedOrder.itemsSummary || "—"}
                  </p>
                )}
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                {selectedOrder.hasPreorder ? (
                  <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
                    Preorder
                  </span>
                ) : null}
                {selectedOrder.hasBackorder ? (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                    Backorder
                  </span>
                ) : null}
              </div>
              <div className="flex items-start justify-between gap-4">
                <span className="shrink-0 text-[#9d6b82]">Payment Method:</span>
                <span className="min-w-0 break-words text-right font-medium text-[#831843]">
                  {selectedOrder.paymentMethod}
                </span>
              </div>
              <div className="flex items-start justify-between gap-4">
                <span className="shrink-0 text-[#9d6b82]">Payment Status:</span>
                <span className="min-w-0 break-words text-right font-bold text-emerald-600">
                  {selectedOrder.paymentStatus}
                </span>
              </div>
              <div className="flex justify-between border-t border-pink-100 pt-2 text-sm">
                <span className="font-semibold text-[#831843]">Total Paid:</span>
                <span className="font-bold text-pink-600">{formatPrice(selectedOrder.totalAmount, currency)}</span>
              </div>
            </div>

            <div className="no-print mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="admin-glass-pill px-4 py-2 text-xs font-semibold text-[#831843]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => printSlip(selectedOrder)}
                className="admin-glass-button px-4 py-2 text-xs font-semibold"
              >
                Print Slip
              </button>

            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/* ---------------- Lightweight Inline Icons ---------------- */
function ShoppingBagIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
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

function ClockIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function TruckIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect width="16" height="13" x="1" y="4" rx="2" />
      <polygon points="17 8 20 8 23 11 23 17 17 17 17 8" />
      <circle cx="5.5" cy="18.5" r="2.5" />
      <circle cx="18.5" cy="18.5" r="2.5" />
    </svg>
  );
}

function DollarSignIcon({ className }) {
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

function RefreshIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.19" />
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
