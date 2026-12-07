"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Banknote,
  Download,
  Eye,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useCurrency } from "@/lib/useCurrency";
import { formatPrice } from "@/lib/format";
import { toCsv } from "@/lib/csv";

const STORE_OPTIONS = [
  "Storelo Online Store",
  "Lahore — Gulberg Flagship Store",
  "Karachi — Clifton Boutique",
  "Islamabad — F-7 Markaz Studio",
];

const PAYMENT_METHOD_SUGGESTIONS = [
  "Cash",
  "Card",
  "Bank Transfer",
  "JazzCash",
  "Easypaisa",
];

function formatDateTime(value) {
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

function deliverymanLabel(dm) {
  const fullName = `${dm.firstName || ""} ${dm.lastName || ""}`.trim();
  return fullName ? `${fullName} (${dm.phone || dm.email})` : dm.email;
}

const fieldClass =
  "admin-glass-input mt-1.5 w-full px-3.5 py-2.5 text-sm text-[#3f1d2e] outline-none disabled:cursor-not-allowed disabled:opacity-60";

export default function CollectCashPage() {
  const currency = useCurrency();

  const [transactions, setTransactions] = useState([]);
  const [deliverymen, setDeliverymen] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  // Form state
  const [collectFromType, setCollectFromType] = useState("Deliveryman");
  const [storeName, setStoreName] = useState("");
  const [deliverymanId, setDeliverymanId] = useState("");
  const [employees, setEmployees] = useState([]);
  const [employeeId, setEmployeeId] = useState("");

  const [paymentMethod, setPaymentMethod] = useState("");
  const [reference, setReference] = useState("");
  const [amount, setAmount] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  // Table state
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedTx, setSelectedTx] = useState(null);
  const [deletingId, setDeletingId] = useState("");
  const [tableError, setTableError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [txRes, dmRes, empRes] = await Promise.all([
          fetch("/api/admin/collect-cash", { cache: "no-store" }),
          fetch("/api/admin/deliverymen", { cache: "no-store" }),
          fetch("/api/admin/employees", { cache: "no-store" }),
        ]);
        if (!active) return;

        if (
          txRes.status === 401 ||
          dmRes.status === 401 ||
          empRes.status === 401
        ) {
          setTableError("Session expired. Please log in again.");
          return;
        }

        if (!empRes.ok) {
          setTableError("Unable to load employees. Please refresh.");
          return;
        }

        const txData = txRes.ok ? await txRes.json() : [];
        const dmData = dmRes.ok ? await dmRes.json() : [];
        const empData = empRes.ok ? await empRes.json() : [];
        if (!active) return;

        setTransactions(Array.isArray(txData) ? txData : []);
        setDeliverymen(Array.isArray(dmData) ? dmData : []);
        setEmployees(
          Array.isArray(empData)
            ? empData.filter((employee) => employee.status === "Active")
            : []
        );
        setTableError("");
      } catch {
        if (active) {
          setTableError("Unable to load cash collection history.");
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

  const refreshData = useCallback(() => {
    setLoading(true);
    setRefreshKey((k) => k + 1);
  }, []);

  function handleReset() {
    setCollectFromType("Deliveryman");
    setStoreName("");
    setDeliverymanId("");
    setPaymentMethod("");
    setReference("");
    setAmount("");
    setFormError("");
    setFormSuccess("");
    setEmployeeId("");
  }

  function handleTypeChange(nextType) {
    setCollectFromType(nextType);
    setFormError("");
    setEmployeeId("");
    setDeliverymanId("");
    setStoreName("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");

    if (collectFromType === "Deliveryman" && !deliverymanId) {
      setFormError("Please select a deliveryman.");
      return;
    }

    if (collectFromType === "Employee" && !employeeId) {
      setFormError("Please select an employee.");
      return;
    }

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFormError("Please enter a valid amount greater than 0.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/collect-cash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collectFromType,
          deliverymanId: collectFromType === "Deliveryman" ? deliverymanId : null,
          employeeId: collectFromType === "Employee" ? employeeId : null,
          paymentMethod: paymentMethod.trim() || "Cash",
          reference: reference.trim(),
          amount: numericAmount,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFormError(data.error || "Unable to collect cash.");
        return;
      }

      setTransactions((prev) => [data, ...prev]);
      setStoreName("");
      setDeliverymanId("");
      setEmployeeId("");
      setPaymentMethod("");
      setReference("");
      setAmount("");
      setFormSuccess(
        `Cash collected (${formatPrice(data.amount, currency)}) from ${data.collectedFromName}.`
      );
    } catch {
      setFormError("Network error while recording transaction.");
    } finally {
      setSubmitting(false);
    }
  }

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((item) => {
      if (typeFilter !== "all" && item.collectFromType !== typeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (item.reference || "").toLowerCase().includes(q) ||
        (item.collectedFromName || "").toLowerCase().includes(q) ||
        (item.paymentMethod || "").toLowerCase().includes(q) ||
        (item.collectFromType || "").toLowerCase().includes(q)
      );
    });
  }, [transactions, searchQuery, typeFilter]);

  const totalCollected = useMemo(
    () => filtered.reduce((sum, item) => sum + Number(item.amount || 0), 0),
    [filtered]
  );

  function handleExportCsv() {
    if (!filtered.length) return;
    const rows = [
      [
        "SL",
        "Collect From",
        "Type",
        "Payment Method",
        "Received At",
        `Amount (${currency})`,
        "Reference",
        "Collected By",
      ],
      ...filtered.map((item, idx) => [
        idx + 1,
        item.collectedFromName,
        item.collectFromType,
        item.paymentMethod || "Cash",
        formatDateTime(item.receivedAt || item.createdAt),
        Number(item.amount || 0).toFixed(2),
        item.reference || "",
        item.collectedBy || "",
      ]),
    ];

    const csv = toCsv(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "collect-cash-history.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this cash collection record?")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/collect-cash/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setTransactions((prev) => prev.filter((item) => item.id !== id));
      if (selectedTx?.id === id) setSelectedTx(null);
    } catch {
      setTableError("Unable to delete transaction.");
    } finally {
      setDeletingId("");
    }
  }

  return (
    <section className="min-w-0 flex-1 space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-pink-600">
            Business Management
          </p>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-pink-100 text-[#9d174d]">
              <Banknote className="h-5 w-5" />
            </span>
            <h1 className="font-playfair text-3xl text-[#831843] sm:text-4xl">
              Collect Cash Transaction
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={refreshData}
          disabled={loading}
          className="admin-glass-pill flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#831843] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </header>

      {/* Top Form Card */}
      <form
        onSubmit={handleSubmit}
        className="admin-glass-card p-6"
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {/* Collect From */}
          <div>
            <label
              htmlFor="collect-from-type"
              className="block text-xs font-semibold text-[#7c4a5e]"
            >
              Collect From
            </label>
            <select
              id="collect-from-type"
              value={collectFromType}
              onChange={(e) => handleTypeChange(e.target.value)}
              className={fieldClass}
            >
              <option value="Deliveryman">Deliveryman</option>
              <option value="Employee">Employee</option>
            </select>
          </div>

          {collectFromType === "Deliveryman" ? (
          <div>
            <label
              htmlFor="collect-deliveryman"
              className="block text-xs font-semibold text-[#7c4a5e]"
            >
              Deliveryman
            </label>
            <select
              id="collect-deliveryman"
              value={deliverymanId}
              disabled={collectFromType !== "Deliveryman"}
              onChange={(e) => setDeliverymanId(e.target.value)}
              className={fieldClass}
            >
              <option value="">
                {deliverymen.length === 0
                  ? "No deliverymen available"
                  : "Select deliveryman"}
              </option>
              {deliverymen.map((dm) => (
                <option key={dm.id} value={dm.id}>
                  {deliverymanLabel(dm)}
                </option>
              ))}
            </select>
          </div>
          ) : collectFromType === "Employee" ? (
            <div>
              <label
                htmlFor="collect-employee"
                className="block text-xs font-semibold text-[#7c4a5e]"
              >
                Employee
              </label>
              <select
                id="collect-employee"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className={fieldClass}
              >
                <option value="">
                  {employees.length === 0
                    ? "No active employees available"
                    : "Select employee"}
                </option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {`${employee.firstName} ${employee.lastName || ""}`.trim()}{" "}
                    ({employee.email})
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {/* Payment Method */}
          <div>
            <label
              htmlFor="collect-payment-method"
              className="block text-xs font-semibold text-[#7c4a5e]"
            >
              Payment Method
            </label>
            <input
              id="collect-payment-method"
              type="text"
              list="payment-method-options"
              placeholder="Ex : Card"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className={fieldClass}
            />
            <datalist id="payment-method-options">
              {PAYMENT_METHOD_SUGGESTIONS.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </div>

          {/* Reference */}
          <div>
            <label
              htmlFor="collect-reference"
              className="block text-xs font-semibold text-[#7c4a5e]"
            >
              Reference
            </label>
            <input
              id="collect-reference"
              type="text"
              placeholder="Ex : Order # or Receipt #"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              className={fieldClass}
            />
          </div>

          {/* Amount */}
          <div>
            <label
              htmlFor="collect-amount"
              className="block text-xs font-semibold text-[#7c4a5e]"
            >
              Amount ({currency})
            </label>
            <input
              id="collect-amount"
              type="number"
              min="0.01"
              step="any"
              required
              placeholder="Ex : 1000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={fieldClass}
            />
          </div>
        </div>

        {formError ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
          >
            {formError}
          </div>
        ) : null}

        {formSuccess ? (
          <div
            role="status"
            className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
          >
            {formSuccess}
          </div>
        ) : null}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="admin-glass-pill px-6 py-2.5 text-sm font-semibold text-[#831843]"
          >
            Reset
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="admin-glass-button px-6 py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            {submitting ? "Collecting..." : "Collect Cash"}
          </button>
        </div>
      </form>

      {/* Bottom Transaction History Card */}
      <div className="admin-glass-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/60 px-6 py-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-playfair text-xl font-semibold text-[#831843]">
              Transaction History
            </h2>
            <span className="rounded-full bg-pink-100 px-2.5 py-0.5 text-xs font-bold text-[#9d174d]">
              {filtered.length}
            </span>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-xs font-semibold text-emerald-700">
              Total: {formatPrice(totalCollected, currency)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter by collection type"
              className="admin-glass-input px-3 py-2 text-xs font-semibold text-[#831843] outline-none"
            >
              <option value="all">All Types</option>
              <option value="Deliveryman">Deliveryman</option>
              <option value="Employee">Employee</option>
            </select>

            <div className="relative">
              <input
                type="text"
                placeholder="Ex: Reference"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="admin-glass-input w-48 py-2 pl-3 pr-9 text-xs text-[#3f1d2e] outline-none sm:w-56"
              />
              <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9d6b82]" />
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={!filtered.length}
              className="admin-glass-pill inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#831843] disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </button>
          </div>
        </div>

        {tableError ? (
          <div className="m-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {tableError}
          </div>
        ) : null}

        {loading ? (
          <div className="space-y-3 p-6">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-xl bg-pink-50/70"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Banknote className="mx-auto h-10 w-10 text-pink-300" />
            <p className="mt-3 font-playfair text-lg text-[#831843]">
              No Cash Collection Transactions
            </p>
            <p className="mt-1 text-xs text-[#9d6b82]">
              Use the Collect Cash Transaction form above to record received cash.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-white/60 bg-white/40 text-xs uppercase tracking-wider text-[#7c4a5e]">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">SL</th>
                    <th className="px-5 py-3.5 font-semibold">Collect From</th>
                    <th className="px-5 py-3.5 font-semibold">Type</th>
                    <th className="px-5 py-3.5 font-semibold">Received At</th>
                    <th className="px-5 py-3.5 font-semibold">Amount</th>
                    <th className="px-5 py-3.5 font-semibold">Reference</th>
                    <th className="px-5 py-3.5 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/50">
                  {filtered.map((item, idx) => (
                    <tr key={item.id} className="transition hover:bg-white/35">
                      <td className="px-5 py-3.5 text-xs text-[#9d6b82]">
                        {idx + 1}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#3f1d2e]">
                          {item.collectedFromName}
                        </p>
                        <p className="text-xs text-[#9d6b82]">
                          Method: {item.paymentMethod || "Cash"}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            item.collectFromType === "Deliveryman"
                              ? "border-pink-200 bg-pink-50 text-[#9d174d]"
                              : "border-purple-200 bg-purple-50 text-purple-700"
                          }`}
                        >
                          {item.collectFromType}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#7c4a5e]">
                        {formatDateTime(item.receivedAt || item.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-emerald-700">
                        {formatPrice(item.amount, currency)}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#5d3347]">
                        {item.reference || "—"}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedTx(item)}
                            aria-label="View transaction details"
                            className="admin-glass-pill rounded-lg p-1.5 text-[#831843]"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            disabled={deletingId === item.id}
                            aria-label="Delete transaction"
                            className="admin-glass-pill rounded-lg p-1.5 text-red-600 disabled:opacity-50"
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

          <div className="divide-y divide-white/50 md:hidden">
            {filtered.map((item, idx) => (
              <div key={item.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#831843]">
                      {item.collectedFromName}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#9d6b82]">
                      Method: {item.paymentMethod || "Cash"}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-emerald-700">
                    {formatPrice(item.amount, currency)}
                  </span>
                </div>

                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-[#9d6b82]">Type</dt>
                    <dd className="mt-0.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          item.collectFromType === "Deliveryman"
                            ? "border-pink-200 bg-pink-50 text-[#9d174d]"
                            : "border-purple-200 bg-purple-50 text-purple-700"
                        }`}
                      >
                        {item.collectFromType}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#9d6b82]">Received At</dt>
                    <dd className="mt-0.5 text-[#3f1d2e]">
                      {formatDateTime(item.receivedAt || item.createdAt)}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[#9d6b82]">Reference</dt>
                    <dd className="mt-0.5 break-words text-[#3f1d2e]">
                      {item.reference || "—"}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[#9d6b82]">SL</dt>
                    <dd className="mt-0.5 text-[#3f1d2e]">{idx + 1}</dd>
                  </div>
                </dl>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTx(item)}
                    aria-label="View transaction details"
                    className="flex-1 rounded-lg border border-white/70 bg-white/70 px-3 py-2 text-center text-xs font-semibold text-[#831843] transition hover:bg-white"
                  >
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    disabled={deletingId === item.id}
                    aria-label="Delete transaction"
                    className="flex-1 rounded-lg border border-white/70 bg-white/70 px-3 py-2 text-center text-xs font-semibold text-red-600 transition hover:bg-white disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
          </>
        )}
      </div>

      {/* Transaction Detail Modal */}
      {selectedTx ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="admin-glass-modal w-full max-w-md p-6">
            <div className="flex items-start justify-between border-b border-white/60 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-pink-600">
                  Cash Collection Receipt
                </p>
                <h3 className="mt-1 font-playfair text-2xl text-[#831843]">
                  {formatPrice(selectedTx.amount, currency)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="rounded-lg p-1.5 text-[#9d6b82] hover:bg-pink-50 hover:text-[#831843]"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[#9d6b82]">Collect From</dt>
                <dd className="font-semibold text-[#3f1d2e]">
                  {selectedTx.collectedFromName}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#9d6b82]">Type</dt>
                <dd className="font-medium text-[#3f1d2e]">
                  {selectedTx.collectFromType}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#9d6b82]">Payment Method</dt>
                <dd className="font-medium text-[#3f1d2e]">
                  {selectedTx.paymentMethod || "Cash"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#9d6b82]">Reference</dt>
                <dd className="font-medium text-[#3f1d2e]">
                  {selectedTx.reference || "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#9d6b82]">Received At</dt>
                <dd className="font-medium text-[#3f1d2e]">
                  {formatDateTime(selectedTx.receivedAt || selectedTx.createdAt)}
                </dd>
              </div>
              {selectedTx.collectedBy ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-[#9d6b82]">Collected By</dt>
                  <dd className="font-medium text-[#3f1d2e]">
                    {selectedTx.collectedBy}
                  </dd>
                </div>
              ) : null}
            </dl>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="admin-glass-button px-5 py-2 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
