
"use client";

import { useCurrency } from "@/lib/useCurrency";
import { formatPrice } from "@/lib/format";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";

export default function OrdersTable({ statusFilter = "all", pageTitle = "Orders" }) {
  const currency = useCurrency();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const itemsPerPage = 10;

  // Column toggle
  const [showColumns, setShowColumns] = useState(false);
  const [columns, setColumns] = useState({
    order: true,
    date: true,
    customer: true,
    total: true,
    status: true,
    actions: true,
  });
  const columnDropdownRef = useRef(null);

  // Export dropdown
  const [showExport, setShowExport] = useState(false);
  const exportDropdownRef = useRef(null);

  function toggleColumn(key) {
    setColumns((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (columnDropdownRef.current && !columnDropdownRef.current.contains(e.target)) {
        setShowColumns(false);
      }
      if (exportDropdownRef.current && !exportDropdownRef.current.contains(e.target)) {
        setShowExport(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setOrders(Array.isArray(data) ? data : []);
      setError("");
    } catch {
      setError("Unable to load orders. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const result = orders.filter((order) => {
      const matchesSearch =
        (order.orderNumber || "").toLowerCase().includes(q) ||
        (order.customer?.name || "").toLowerCase().includes(q) ||
        (order.customer?.email || "").toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "all" ||
        order.status?.toLowerCase() === statusFilter.toLowerCase();
      return matchesSearch && matchesStatus;
    });
    result.sort((a, b) => new Date(b.date) - new Date(a.date));
    return result;
  }, [orders, searchQuery, statusFilter]);

  function exportCSV() {
    const rows = [
      ["#", "Order ID", "Date", "Customer", "Email", "Phone", "Items", "Total", "Payment", "Status"],
      ...filteredOrders.map((o, i) => [
        i + 1,
        o.orderNumber,
        new Date(o.date).toLocaleDateString("en-US"),
        o.customer?.name || "",
        o.customer?.email || "",
        o.customer?.phone || "",
        o.itemsCount,
        o.totalAmount,
        o.paymentMethod,
        o.status,
      ]),
    ];
    // Escape double quotes so names containing " don't break the CSV
    const csv = rows
      .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `orders-${statusFilter}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setShowExport(false);
  }
async function exportPDF() {
  // Load PDF libraries only when needed (avoids SSR/build errors)
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const doc = new jsPDF();

  doc.setFontSize(14);
  doc.text(pageTitle, 14, 15);
  doc.setFontSize(9);
  doc.text(`Total: ${filteredOrders.length} orders`, 14, 22);

  autoTable(doc, {
    startY: 28,
    head: [["#", "Order ID", "Date", "Customer", "Total", "Payment", "Status"]],
    body: filteredOrders.map((o, i) => [
      i + 1,
      o.orderNumber,
      new Date(o.date).toLocaleDateString("en-US"),
      o.customer?.name || "",
      formatPrice(o.totalAmount, currency),
      o.paymentMethod,
      o.status,
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [174, 113, 137] },
  });

  doc.save(`orders-${statusFilter}.pdf`);
  setShowExport(false);
}

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentItems = filteredOrders.slice(startIndex, startIndex + itemsPerPage);

  const STATUS_BADGE = {
    Delivered: "bg-emerald-100 text-emerald-700 border-emerald-200",
    Shipped: "bg-blue-100 text-blue-700 border-blue-200",
    Processing: "bg-amber-100 text-amber-700 border-amber-200",
    Cancelled: "bg-rose-100 text-rose-700 border-rose-200",
    "Pending Payment": "bg-gray-100 text-gray-700 border-gray-200",
    Confirmed: "bg-purple-100 text-purple-700 border-purple-200",
    "Ready for Delivery": "bg-teal-100 text-teal-700 border-teal-200",
  };

  const COLUMN_LABELS = [
    { key: "order", label: "Order" },
    { key: "date", label: "Date" },
    { key: "customer", label: "Customer" },
    { key: "total", label: "Total Amount" },
    { key: "status", label: "Order Status" },
    { key: "actions", label: "Actions" },
  ];

  return (
    <section className="min-w-0 flex-1">
      {/* Header */}
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-playfair text-3xl text-[#831843] sm:text-4xl">
            {pageTitle}
            <span className="admin-glass-pill ml-3 inline-flex h-7 w-7 items-center justify-center rounded-full font-sans text-sm font-bold text-pink-700">
              {filteredOrders.length}
            </span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Refresh */}
          <button
            onClick={() => fetchOrders()}
            disabled={loading}
            className="admin-glass-pill flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#831843] disabled:opacity-50"
          >
            <svg
              viewBox="0 0 24 24"
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5" />
            </svg>
            Refresh
          </button>

          {/* Export Dropdown */}
          <div className="relative" ref={exportDropdownRef}>
            <button
              onClick={() => setShowExport((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold transition ${
                showExport
                  ? "admin-glass-active text-pink-700"
                  : "admin-glass-pill text-[#831843]"
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Export ▾
            </button>

            {showExport && (
              <div className="admin-glass-modal absolute right-0 top-10 z-30 w-44 overflow-hidden">
                <button
                  onClick={exportCSV}
                  className="flex w-full items-center gap-2.5 px-4 py-3 text-left text-xs text-[#3f1d2e] transition hover:bg-white/60"
                >
                  <span className="text-base">📊</span>
                  Export Excel (CSV)
                </button>
                <div className="mx-3 h-px bg-white/60" />
                <button
                  onClick={exportPDF}
                  className="flex w-full items-center gap-2.5 px-4 py-3 text-left text-xs text-[#3f1d2e] transition hover:bg-white/60"
                >
                  <span className="text-base">📄</span>
                  Export PDF
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Search + Column */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <svg
            viewBox="0 0 24 24"
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9d6b82]"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            placeholder="Search by order ID, customer name..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="admin-glass-input w-full py-2.5 pl-9 pr-4 text-sm text-[#3f1d2e] outline-none"
          />
        </div>

        {/* Column Toggle */}
        <div className="relative" ref={columnDropdownRef}>
          <button
            onClick={() => setShowColumns((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-2.5 text-sm font-semibold transition ${
              showColumns
                ? "admin-glass-active text-pink-700"
                : "admin-glass-pill text-[#831843]"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
            </svg>
            Column
          </button>

          {showColumns && (
            <div className="admin-glass-modal absolute right-0 top-11 z-30 w-52 p-3">
              <p className="mb-2.5 text-[10px] font-bold uppercase tracking-wider text-[#9d6b82]">
                Toggle Columns
              </p>
              <div className="space-y-1">
                {COLUMN_LABELS.map(({ key, label }) => (
                  <div
                    key={key}
                    onClick={() => toggleColumn(key)}
                    className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 transition hover:bg-white/50"
                  >
                    <span className="text-xs text-[#3f1d2e]">{label}</span>
                    <div
                      className={`relative h-5 w-9 rounded-full transition-colors duration-200 ${
                        columns[key] ? "bg-pink-500" : "bg-gray-200"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                          columns[key] ? "translate-x-4" : "translate-x-0.5"
                        }`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-2xl bg-white/45" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-6 text-center text-sm text-rose-700 backdrop-blur">
          {error}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="admin-glass-card p-12 text-center">
          <p className="text-sm font-medium text-[#831843]">No orders found</p>
          <p className="mt-1 text-xs text-[#9d6b82]">Try adjusting your search.</p>
        </div>
      ) : (
        <>
        <div className="admin-glass-card hidden overflow-hidden md:block">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/60 bg-white/40 text-xs font-semibold uppercase tracking-wider text-[#9d6b82]">
                <tr>
                  <th className="px-4 py-3">#</th>
                  {columns.order && <th className="px-4 py-3">Order ID</th>}
                  {columns.date && <th className="px-4 py-3">Order Date</th>}
                  {columns.customer && <th className="px-4 py-3">Customer</th>}
                  {columns.total && <th className="px-4 py-3">Total Amount</th>}
                  {columns.status && <th className="px-4 py-3">Order Status</th>}
                  {columns.actions && <th className="px-4 py-3 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {currentItems.map((order, index) => (
                  <tr key={order.id} className="border-b border-white/50 last:border-0 transition hover:bg-white/35">
                    <td className="px-4 py-3.5 text-xs text-[#9d6b82]">{startIndex + index + 1}</td>

                    {columns.order && (
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#831843]">{order.orderNumber}</p>
                      </td>
                    )}

                    {columns.date && (
                      <td className="px-4 py-3.5 text-xs text-[#9d6b82]">
                        {new Date(order.date).toLocaleDateString("en-US", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                        <br />
                        {new Date(order.date).toLocaleTimeString("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                    )}

                    {columns.customer && (
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#3f1d2e]">{order.customer?.name}</p>
                        <p className="text-xs text-[#9d6b82]">
                          {order.customer?.phone || order.customer?.email}
                        </p>
                      </td>
                    )}

                    {columns.total && (
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#831843]">
                          {formatPrice(order.totalAmount, currency)}
                        </p>
                        <p
                          className={`text-xs font-medium ${
                            order.paymentStatus === "Paid" ? "text-emerald-600" : "text-rose-500"
                          }`}
                        >
                          {order.paymentStatus}
                        </p>
                      </td>
                    )}

                    {columns.status && (
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                            STATUS_BADGE[order.status] || "bg-gray-100 text-gray-700 border-gray-200"
                          }`}
                        >
                          {order.status}
                        </span>
                        <p className="mt-1 text-[11px] text-[#9d6b82]">{order.paymentMethod}</p>
                      </td>
                    )}

                    {columns.actions && (
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedOrder(order)}
                            className="admin-glass-pill rounded-lg p-1.5 text-[#831843]"
                            title="View Invoice"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              className="h-3.5 w-3.5"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                            >
                              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          </button>
                          <Link
                            href="/admin/orders/manage"
                            className="admin-glass-pill rounded-lg p-1.5 text-[#831843]"
                            title="Manage"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              className="h-3.5 w-3.5"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                            >
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                          </Link>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile: card list */}
        <div className="admin-glass-card divide-y divide-white/50 md:hidden">
          {currentItems.map((order, index) => (
            <div key={order.id} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#831843]">
                    {columns.order ? order.orderNumber : `Order ${startIndex + index + 1}`}
                  </p>
                  {columns.customer && (
                    <>
                      <p className="mt-0.5 truncate text-xs font-medium text-[#3f1d2e]">
                        {order.customer?.name || "—"}
                      </p>
                      <p className="truncate text-[11px] text-[#9d6b82]">
                        {order.customer?.phone || order.customer?.email || ""}
                      </p>
                    </>
                  )}
                </div>

                {columns.status && (
                  <span
                    className={`shrink-0 rounded-md border px-2 py-1 text-[10px] font-semibold ${
                      STATUS_BADGE[order.status] || "bg-gray-100 text-gray-700 border-gray-200"
                    }`}
                  >
                    {order.status}
                  </span>
                )}
              </div>

              {(columns.date || columns.total) && (
                <dl className="grid grid-cols-2 gap-2 text-xs">
                  {columns.date && (
                    <div>
                      <dt className="text-[#9d6b82]">Date</dt>
                      <dd className="mt-0.5 text-[#3f1d2e]">
                        {new Date(order.date).toLocaleDateString("en-US", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </dd>
                    </div>
                  )}

                  {columns.total && (
                    <div>
                      <dt className="text-[#9d6b82]">Total</dt>
                      <dd className="mt-0.5 font-semibold text-[#831843]">
                        {formatPrice(order.totalAmount, currency)}
                      </dd>
                      <dd
                        className={`text-[11px] font-medium ${
                          order.paymentStatus === "Paid" ? "text-emerald-600" : "text-rose-500"
                        }`}
                      >
                        {order.paymentStatus}
                      </dd>
                    </div>
                  )}
                </dl>
              )}

              {columns.actions && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedOrder(order)}
                    className="flex-1 rounded-lg border border-white/70 bg-white/70 px-3 py-2 text-center text-xs font-semibold text-[#831843] transition hover:bg-white"
                  >
                    View Invoice
                  </button>
                  <Link
                    href="/admin/orders/manage"
                    className="flex-1 rounded-lg border border-white/70 bg-white/70 px-3 py-2 text-center text-xs font-semibold text-[#831843] transition hover:bg-white"
                  >
                    Manage
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>
        </>
      )}

      {/* Pagination */}
      {filteredOrders.length > itemsPerPage && (
        <div className="mt-5 flex items-center justify-between text-xs text-[#9d6b82]">
          <p>
            Showing {startIndex + 1}–{Math.min(startIndex + itemsPerPage, filteredOrders.length)} of{" "}
            {filteredOrders.length}
          </p>
          <div className="flex items-center gap-2">
            <button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
              className="admin-glass-pill px-3 py-1.5 font-medium text-[#831843] disabled:opacity-40"
            >
              Previous
            </button>
            <span className="font-semibold text-[#831843]">
              {currentPage} / {totalPages}
            </span>
            <button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
              className="admin-glass-pill px-3 py-1.5 font-medium text-[#831843] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div
            id="print-area"
            className="admin-glass-modal max-h-[85vh] w-full max-w-md overflow-y-auto p-6"
          >
            <div className="flex items-start justify-between border-b border-white/60 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-pink-600">Invoice</p>
                <h3 className="font-playfair text-2xl text-[#831843]">{selectedOrder.orderNumber}</h3>
                <p className="text-xs text-[#9d6b82]">
                  {new Date(selectedOrder.date).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="no-print rounded-lg p-1.5 text-gray-400 hover:bg-pink-50"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              {[
                ["Customer", selectedOrder.customer?.name],
                ["Email", selectedOrder.customer?.email],
                ["Phone", selectedOrder.customer?.phone],
                ["Payment", selectedOrder.paymentMethod],
                ["Payment Status", selectedOrder.paymentStatus],
                ["Order Status", selectedOrder.status],
              ].map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-4">
                  <span className="shrink-0 text-[#9d6b82]">{label}:</span>
                  <span className="min-w-0 break-words text-right font-medium text-[#831843]">
                    {value}
                  </span>
                </div>
              ))}

              {/* Items in their own block so long titles don't mix with the label */}
              <div>
                <span className="text-[#9d6b82]">Items:</span>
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

              <div className="flex justify-between border-t border-pink-100 pt-2 text-sm">
                <span className="font-semibold text-[#831843]">Total:</span>
                <span className="font-bold text-pink-600">
                  {formatPrice(selectedOrder.totalAmount, currency)}
                </span>
              </div>
            </div>

            <div className="no-print mt-5 flex justify-end gap-2">
              <button
                onClick={() => setSelectedOrder(null)}
                className="admin-glass-pill px-4 py-2 text-xs font-semibold text-[#831843]"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="admin-glass-button px-4 py-2 text-xs font-semibold"
              >
                Print
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}