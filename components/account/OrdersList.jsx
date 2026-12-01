"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Package,
  Truck,
  CheckCircle2,
  Clock,
  XCircle,
  CreditCard,
  ChevronDown,
  RotateCcw,
  Search,
  X,
  MapPin,
  ExternalLink,
  Copy,
  Check,
  AlertTriangle,
  ShoppingBag,
  ArrowUpDown,
} from "lucide-react";
import { useCart } from "@/lib/useCart";

const FILTERS = [
  { key: "all", label: "All Orders" },
  { key: "Processing", label: "Processing" },
  { key: "Shipped", label: "Shipped" },
  { key: "Delivered", label: "Delivered" },
  { key: "Cancelled", label: "Cancelled" },
];

const STATUS_CONFIG = {
  Processing: {
    label: "Processing",
    badge: "bg-amber-50 text-amber-800 border-amber-200/80",
    dot: "bg-amber-500 animate-pulse",
    Icon: Clock,
    banner: "Your order is confirmed and currently being prepared for dispatch.",
  },
  Shipped: {
    label: "Shipped",
    badge: "bg-blue-50 text-blue-700 border-blue-200/80",
    dot: "bg-blue-500",
    Icon: Truck,
    banner: "Your parcel is on its way with the courier and will arrive soon.",
  },
  Delivered: {
    label: "Delivered",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    dot: "bg-emerald-500",
    Icon: CheckCircle2,
    banner: "Package delivered! We hope you love your purchase.",
  },
  Cancelled: {
    label: "Cancelled",
    badge: "bg-rose-50 text-rose-700 border-rose-200/80",
    dot: "bg-rose-500",
    Icon: XCircle,
    banner: "This order was cancelled. Any reserved items have been restocked.",
  },
  "Pending Payment": {
    label: "Pending Payment",
    badge: "bg-sky-50 text-sky-800 border-sky-200/80",
    dot: "bg-sky-500",
    Icon: CreditCard,
    banner: "Awaiting payment verification before order processing begins.",
  },
};

const TRACK_STEPS = [
  { key: "Processing", label: "Confirmed & Packing" },
  { key: "Shipped", label: "Handed to Courier" },
  { key: "Delivered", label: "Delivered" },
];

function OrderTracker({ status, dateLabel }) {
  if (status === "Cancelled") {
    return (
      <div className="mt-4 flex items-center gap-3 rounded-xl border border-rose-200/80 bg-rose-50/70 p-3.5 text-xs text-rose-800">
        <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
        <p>This order was cancelled. Real-time delivery tracking is unavailable.</p>
      </div>
    );
  }

  if (status === "Pending Payment") {
    return (
      <div className="mt-4 flex items-center gap-3 rounded-xl border border-sky-200/80 bg-sky-50/70 p-3.5 text-xs text-sky-800">
        <Clock className="h-4 w-4 shrink-0 text-sky-600" />
        <p>Tracking will start automatically once payment confirmation is received.</p>
      </div>
    );
  }

  const currentStepIndex = Math.max(
    TRACK_STEPS.findIndex((s) => s.key === status),
    0
  );

  return (
    <div className="mt-4 rounded-xl border border-[#ece7df] bg-[#faf8f5] p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold text-[#1f2119]">
          Delivery Progress
        </span>
        <span className="text-[11px] text-[#8b8679]">
          Status updated recently
        </span>
      </div>

      <div className="relative mt-4">
        {/* Progress connector line */}
        <div className="absolute left-[18px] right-[18px] top-3.5 hidden h-1 -translate-y-1/2 bg-[#e8e2d5] sm:block">
          <div
            className="h-full bg-[#ae7189] transition-all duration-500 ease-out"
            style={{
              width: `${(currentStepIndex / (TRACK_STEPS.length - 1)) * 100}%`,
            }}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-2">
          {TRACK_STEPS.map((step, idx) => {
            const isDone = idx <= currentStepIndex;
            const isCurrent = idx === currentStepIndex;

            return (
              <div
                key={step.key}
                className="relative flex items-center gap-3 sm:flex-col sm:items-center sm:text-center"
              >
                {/* Node icon circle */}
                <div
                  className={`relative z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold transition-all ${
                    isDone
                      ? "bg-[#ae7189] text-white shadow-sm ring-4 ring-[#fbeaf0]"
                      : "bg-[#e8e2d5] text-[#8b8679]"
                  }`}
                >
                  {isDone ? (
                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                  ) : (
                    <span>{idx + 1}</span>
                  )}
                </div>

                {/* Step labels */}
                <div>
                  <p
                    className={`text-xs ${
                      isCurrent
                        ? "font-semibold text-[#1f2119]"
                        : isDone
                        ? "font-medium text-[#4a473e]"
                        : "text-[#9e998d]"
                    }`}
                  >
                    {step.label}
                  </p>
                  {idx === 0 && dateLabel ? (
                    <p className="mt-0.5 text-[10px] text-[#8b8679]">
                      {dateLabel}
                    </p>
                  ) : null}
                  {isCurrent && status === "Delivered" ? (
                    <p className="mt-0.5 text-[10px] font-medium text-emerald-600">
                      Completed
                    </p>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Helpful banner message */}
      <div className="mt-4 rounded-lg bg-white/80 p-2.5 text-xs text-[#6e695d]">
        {STATUS_CONFIG[status]?.banner || "Your order is progressing normally."}
      </div>
    </div>
  );
}

export default function OrdersList({ orders = [] }) {
  const router = useRouter();
  const { addToCart } = useCart();

  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [search, setSearch] = useState("");

  const [openIds, setOpenIds] = useState(() => new Set());
  const [trackIds, setTrackIds] = useState(() => new Set());
  const [expandedItems, setExpandedItems] = useState(() => new Set());

  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [copiedId, setCopiedId] = useState("");

  // Cancel Confirmation Modal State
  const [cancelModalOrder, setCancelModalOrder] = useState(null);

  // Stats calculation
  const stats = useMemo(() => {
    let inProgress = 0;
    let delivered = 0;
    let cancelled = 0;

    for (const o of orders) {
      if (o.status === "Delivered") delivered++;
      else if (o.status === "Cancelled") cancelled++;
      else inProgress++;
    }

    return {
      total: orders.length,
      inProgress,
      delivered,
      cancelled,
    };
  }, [orders]);

  // Counts by filter
  const filterCounts = useMemo(() => {
    const counts = { all: orders.length };
    for (const o of orders) {
      counts[o.status] = (counts[o.status] || 0) + 1;
    }
    return counts;
  }, [orders]);

  // Filtered and Sorted Orders
  const visible = useMemo(() => {
    let list = orders;

    // Status filter
    if (filter !== "all") {
      list = list.filter((order) => order.status === filter);
    }

    // Search query
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter((order) => {
        const matchNumber = order.orderNumber?.toLowerCase().includes(q);
        const matchItems = order.items?.some((item) =>
          item.title?.toLowerCase().includes(q)
        );
        return matchNumber || matchItems;
      });
    }

    // Sort
    return [...list].sort((a, b) => {
      if (sort === "newest") {
        return (b.dateISO || "").localeCompare(a.dateISO || "");
      }
      if (sort === "oldest") {
        return (a.dateISO || "").localeCompare(b.dateISO || "");
      }
      if (sort === "highest") {
        return (b.totalAmount || 0) - (a.totalAmount || 0);
      }
      if (sort === "lowest") {
        return (a.totalAmount || 0) - (b.totalAmount || 0);
      }
      return 0;
    });
  }, [orders, filter, search, sort]);

  // Toggle order details drawer
  function toggleDetails(id) {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // Toggle tracking view
  function toggleTracking(id) {
    setTrackIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // Toggle full items view for orders with > 2 items
  function toggleMoreItems(id) {
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // Copy order number to clipboard
  async function copyOrderNumber(num) {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedId(num);
      setTimeout(() => setCopiedId(""), 2000);
    } catch {
      // fallback
    }
  }

  // Perform cancellation via API
  async function confirmCancelOrder() {
    if (!cancelModalOrder) return;
    const order = cancelModalOrder;

    setError("");
    setSuccessMsg("");
    setBusyId(order.id);

    try {
      const response = await fetch(`/api/account/orders/${order.id}/cancel`, {
        method: "POST",
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Order cancel nahi ho saka.");
      }

      setCancelModalOrder(null);
      setSuccessMsg(`Order #${order.orderNumber} has been successfully cancelled.`);
      router.refresh();
    } catch (err) {
      setError(err.message || "Order cancel nahi ho saka.");
    } finally {
      setBusyId("");
    }
  }

  // Fast 1-click reorder
  async function reorder(order) {
    setError("");
    setSuccessMsg("");
    setBusyId(order.id);

    try {
      let added = 0;
      for (const item of order.items) {
        try {
          await addToCart(item.productId, item.quantity);
          added += 1;
        } catch {
          // Skip if product deleted or unavailable
        }
      }

      if (added === 0) {
        setError(
          "Items from this order are currently out of stock or unavailable."
        );
        return;
      }

      router.push("/cart");
    } finally {
      setBusyId("");
    }
  }

  // Overall zero orders state
  if (orders.length === 0) {
    return (
      <div className="rounded-2xl border border-[#e7e3da] bg-white px-6 py-16 text-center shadow-xs">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#fde5ed] text-[#bc6e83]">
          <ShoppingBag className="h-8 w-8" strokeWidth={1.6} />
        </div>
        <h2 className="mt-4 font-playfair text-2xl font-semibold text-[#1f2119]">
          No orders yet
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#8b8679]">
          You haven&apos;t placed any orders yet. Discover our latest collections and
          find something you love today.
        </p>
        <Link
          href="/#products"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#3c3e2d] px-7 py-3 text-xs font-medium uppercase tracking-[0.16em] text-white shadow-xs transition hover:bg-[#2c2d21]"
        >
          Explore Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Quick Stats Dashboard Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <button
          type="button"
          onClick={() => {
            setFilter("all");
            setSearch("");
          }}
          className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-all ${
            filter === "all" && !search
              ? "border-[#b96d82] bg-[#fbf2f5] ring-2 ring-[#fbeaf0]"
              : "border-[#e7e3da] bg-white hover:border-[#cfc9be]"
          }`}
        >
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f4f1ea] text-[#3c3e2d]">
            <Package className="h-5 w-5" strokeWidth={1.8} />
          </div>
          <div className="min-w-0">
            <p className="text-xl font-bold text-[#1f2119]">{stats.total}</p>
            <p className="truncate text-xs text-[#8b8679]">Total Orders</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setFilter("Processing");
            setSearch("");
          }}
          className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-all ${
            filter === "Processing" && !search
              ? "border-[#b96d82] bg-[#fbf2f5] ring-2 ring-[#fbeaf0]"
              : "border-[#e7e3da] bg-white hover:border-[#cfc9be]"
          }`}
        >
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700">
            <Clock className="h-5 w-5" strokeWidth={1.8} />
          </div>
          <div className="min-w-0">
            <p className="text-xl font-bold text-[#1f2119]">
              {stats.inProgress}
            </p>
            <p className="truncate text-xs text-[#8b8679]">In Progress</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setFilter("Delivered");
            setSearch("");
          }}
          className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-all ${
            filter === "Delivered" && !search
              ? "border-[#b96d82] bg-[#fbf2f5] ring-2 ring-[#fbeaf0]"
              : "border-[#e7e3da] bg-white hover:border-[#cfc9be]"
          }`}
        >
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" strokeWidth={1.8} />
          </div>
          <div className="min-w-0">
            <p className="text-xl font-bold text-[#1f2119]">
              {stats.delivered}
            </p>
            <p className="truncate text-xs text-[#8b8679]">Delivered</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setFilter("Cancelled");
            setSearch("");
          }}
          className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-all ${
            filter === "Cancelled" && !search
              ? "border-[#b96d82] bg-[#fbf2f5] ring-2 ring-[#fbeaf0]"
              : "border-[#e7e3da] bg-white hover:border-[#cfc9be]"
          }`}
        >
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-700">
            <XCircle className="h-5 w-5" strokeWidth={1.8} />
          </div>
          <div className="min-w-0">
            <p className="text-xl font-bold text-[#1f2119]">
              {stats.cancelled}
            </p>
            <p className="truncate text-xs text-[#8b8679]">Cancelled</p>
          </div>
        </button>
      </div>

      {/* 2. Search, Filter Pills & Sort Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#e7e3da] bg-white p-3 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Search box */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9e998d]" />
            <input
              type="text"
              placeholder="Search by order # or product name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-[#e2ddd3] bg-[#faf8f5] py-2 pl-9 pr-9 text-xs text-[#1f2119] placeholder:text-[#a09b8f] focus:border-[#b96d82] focus:bg-white focus:outline-none"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9e998d] hover:text-[#1f2119]"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          {/* Sort dropdown */}
          <div className="flex items-center gap-2">
            <div className="relative w-full sm:w-auto">
              <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9e998d]" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="w-full appearance-none rounded-xl border border-[#e2ddd3] bg-[#faf8f5] py-2 pl-8 pr-8 text-xs font-medium text-[#4a473e] focus:border-[#b96d82] focus:bg-white focus:outline-none sm:w-[150px]"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="highest">Highest Amount</option>
                <option value="lowest">Lowest Amount</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9e998d]" />
            </div>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex gap-1.5 overflow-x-auto pt-1 sm:flex-wrap sm:overflow-visible">
          {FILTERS.map((item) => {
            const active = filter === item.key;
            const count = filterCounts[item.key] || 0;

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? "bg-[#3c3e2d] text-white shadow-xs"
                    : "bg-[#faf8f5] text-[#6b675e] hover:bg-[#f2eee6] hover:text-[#1f2119]"
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                    active
                      ? "bg-white/25 text-white"
                      : "bg-[#e8e2d5] text-[#555248]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Messages / Alerts */}
      {error ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
          <p className="flex-1">{error}</p>
          <button
            type="button"
            onClick={() => setError("")}
            className="text-rose-500 hover:text-rose-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {successMsg ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <p className="flex-1">{successMsg}</p>
          <button
            type="button"
            onClick={() => setSuccessMsg("")}
            className="text-emerald-500 hover:text-emerald-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* 3. Orders List */}
      <div className="space-y-4">
        {visible.map((order) => {
          const isOpen = openIds.has(order.id);
          const isTracking = trackIds.has(order.id);
          const showAllItems = isOpen || expandedItems.has(order.id);
          const isBusy = busyId === order.id;

          const config = STATUS_CONFIG[order.status] || {
            label: order.status,
            badge: "bg-gray-100 text-gray-700 border-gray-200",
            dot: "bg-gray-400",
            Icon: Package,
          };

          const canCancel =
            order.status === "Processing" || order.status === "Pending Payment";
          const canTrack =
            order.status === "Shipped" || order.status === "Delivered";
          const canReorder = canTrack || order.status === "Cancelled";

          const itemsToDisplay = showAllItems
            ? order.items
            : order.items.slice(0, 2);
          const remainingItemsCount = order.items.length - 2;

          return (
            <div
              key={order.id}
              className="overflow-hidden rounded-2xl border border-[#e7e3da] bg-white shadow-xs transition-shadow duration-200 hover:shadow-md"
            >
              {/* Order Card Header */}
              <div className="border-b border-[#f0ede6] bg-[#faf8f5]/60 px-4 py-3.5 sm:px-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  {/* Left: Order # & Date */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#8b8679]">
                        Order
                      </span>
                      <span className="font-mono text-sm font-bold text-[#1f2119]">
                        #{order.orderNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyOrderNumber(order.orderNumber)}
                        title="Copy order number"
                        className="rounded-md p-1 text-[#a39d8f] transition hover:bg-white hover:text-[#1f2119]"
                      >
                        {copiedId === order.orderNumber ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>

                    <p className="flex items-center gap-1.5 text-xs text-[#8b8679]">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Placed on {order.dateLabel}</span>
                      {order.timeLabel ? (
                        <>
                          <span>•</span>
                          <span>{order.timeLabel}</span>
                        </>
                      ) : null}
                    </p>
                  </div>

                  {/* Right: Status Pill & Total */}
                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    {/* Status badge */}
                    <div
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${config.badge}`}
                    >
                      <span className={`h-2 w-2 rounded-full ${config.dot}`} />
                      <span>{config.label}</span>
                    </div>

                    {/* Price */}
                    <div className="text-right">
                      <p className="text-[10px] uppercase tracking-wider text-[#8b8679]">
                        Total
                      </p>
                      <p className="text-base font-bold text-[#1f2119]">
                        {order.totalLabel}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Order Items Section */}
              <div className="px-4 py-4 sm:px-6">
                <div className="space-y-3">
                  {itemsToDisplay.map((item, index) => (
                    <div
                      key={`${item.productId}-${index}`}
                      className="flex items-center gap-3.5 rounded-xl border border-transparent p-1.5 transition hover:border-[#f0ede6] hover:bg-[#faf8f5]/50 sm:gap-4"
                    >
                      {/* Product Thumbnail */}
                      <Link
                        href={`/products/${item.productId}`}
                        className="group relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#ede9e0] bg-[#f7f5f0]"
                      >
                        {item.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.image}
                            alt={item.title}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <Package
                            className="h-6 w-6 text-[#c4bdae]"
                            strokeWidth={1.5}
                          />
                        )}
                      </Link>

                      {/* Product Info */}
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/products/${item.productId}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1f2119] transition hover:text-[#b96d82] sm:text-sm"
                        >
                          <span className="truncate">{item.title}</span>
                          <ExternalLink className="h-3 w-3 shrink-0 opacity-0 group-hover:opacity-100" />
                        </Link>

                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#8b8679]">
                          <span className="rounded-md bg-[#f4f1ea] px-2 py-0.5 text-[11px] font-medium text-[#4a473e]">
                            Qty: {item.quantity}
                          </span>
                          <span>•</span>
                          <span>{item.priceLabel} each</span>
                          {item.isPreorder ? (
                            <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                              Pre-order
                            </span>
                          ) : null}
                        </div>
                      </div>

                      {/* Line Subtotal */}
                      <div className="shrink-0 text-right">
                        <p className="text-xs font-semibold text-[#1f2119] sm:text-sm">
                          {item.lineTotalLabel}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Show more/less items toggle when > 2 items */}
                {order.items.length > 2 && !isOpen ? (
                  <button
                    type="button"
                    onClick={() => toggleMoreItems(order.id)}
                    className="mt-2 text-xs font-medium text-[#ae7189] hover:underline"
                  >
                    {showAllItems
                      ? "Show fewer items"
                      : `+ ${remainingItemsCount} more item${
                          remainingItemsCount > 1 ? "s" : ""
                        }`}
                  </button>
                ) : null}

                {/* Order Tracker Component */}
                {isTracking ? (
                  <OrderTracker
                    status={order.status}
                    dateLabel={order.dateLabel}
                  />
                ) : null}

                {/* Order Details Accordion Drawer */}
                {isOpen ? (
                  <div className="mt-4 border-t border-[#f0ede6] pt-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      {/* Shipping Address Box */}
                      <div className="rounded-xl border border-[#ece7df] bg-[#faf8f5] p-3.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#1f2119]">
                          <MapPin className="h-4 w-4 text-[#ae7189]" />
                          <span>Delivery Address</span>
                        </div>
                        {order.shippingAddress ? (
                          <div className="mt-2 text-xs leading-relaxed text-[#5e5a50]">
                            <p className="font-medium text-[#1f2119]">
                              {order.shippingAddress.name}
                            </p>
                            {order.shippingAddress.address ? (
                              <p>{order.shippingAddress.address}</p>
                            ) : null}
                            <p>
                              {[
                                order.shippingAddress.city,
                                order.shippingAddress.state,
                                order.shippingAddress.postalCode,
                              ]
                                .filter(Boolean)
                                .join(", ")}
                            </p>
                            {order.shippingAddress.phone ? (
                              <p className="mt-1 text-[11px] text-[#8b8679]">
                                Phone: {order.shippingAddress.phone}
                              </p>
                            ) : null}
                          </div>
                        ) : (
                          <p className="mt-2 text-xs text-[#8b8679]">
                            Standard delivery to customer address.
                          </p>
                        )}
                      </div>

                      {/* Payment & Summary Box */}
                      <div className="rounded-xl border border-[#ece7df] bg-[#faf8f5] p-3.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#1f2119]">
                          <CreditCard className="h-4 w-4 text-[#ae7189]" />
                          <span>Payment Information</span>
                        </div>
                        <div className="mt-2 space-y-1.5 text-xs text-[#5e5a50]">
                          <div className="flex justify-between">
                            <span className="text-[#8b8679]">Method</span>
                            <span className="font-medium text-[#1f2119]">
                              {order.paymentMethod}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#8b8679]">Payment Status</span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                order.paymentStatus === "Paid"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {order.paymentStatus}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#8b8679]">Total Items</span>
                            <span className="text-[#1f2119]">
                              {order.items.reduce(
                                (acc, cur) => acc + (cur.quantity || 1),
                                0
                              )}
                            </span>
                          </div>
                          <div className="flex justify-between border-t border-[#e8e2d5] pt-1.5 font-semibold text-[#1f2119]">
                            <span>Grand Total</span>
                            <span>{order.totalLabel}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Order Card Actions Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0ede6] bg-[#faf8f5]/40 px-4 py-3 sm:px-6">
                {/* Left side actions */}
                <div className="flex items-center gap-2">
                  {canTrack ? (
                    <button
                      type="button"
                      onClick={() => toggleTracking(order.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                        isTracking
                          ? "border-[#b96d82] bg-[#fbf2f5] text-[#b96d82]"
                          : "border-[#e0dad0] bg-white text-[#4a473e] hover:bg-[#faf8f5]"
                      }`}
                    >
                      <Truck className="h-3.5 w-3.5" />
                      <span>{isTracking ? "Hide Tracking" : "Track Order"}</span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => toggleDetails(order.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#777265] transition hover:text-[#1f2119]"
                  >
                    <span>{isOpen ? "Hide Details" : "View Details"}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </div>

                {/* Right side actions */}
                <div className="flex items-center gap-2">
                  {canCancel ? (
                    <button
                      type="button"
                      onClick={() => setCancelModalOrder(order)}
                      disabled={isBusy}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Cancel</span>
                    </button>
                  ) : null}

                  {canReorder ? (
                    <button
                      type="button"
                      onClick={() => reorder(order)}
                      disabled={isBusy}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#3c3e2d] px-3.5 py-1.5 text-xs font-medium text-white shadow-xs transition hover:bg-[#2c2d21] disabled:opacity-50"
                    >
                      <RotateCcw
                        className={`h-3.5 w-3.5 ${isBusy ? "animate-spin" : ""}`}
                      />
                      <span>{isBusy ? "Adding to Cart…" : "Buy Again"}</span>
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Zero results for search / filter */}
      {visible.length === 0 ? (
        <div className="rounded-2xl border border-[#e7e3da] bg-white px-6 py-12 text-center shadow-xs">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#f4f1ea] text-[#8b8679]">
            <Search className="h-6 w-6" strokeWidth={1.5} />
          </div>
          <h3 className="mt-3 font-semibold text-[#1f2119]">
            No matching orders
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-xs text-[#8b8679]">
            {search
              ? `We couldn't find any orders matching "${search}".`
              : "No orders found in this category."}
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter("all");
              setSearch("");
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#d6cfc2] bg-white px-4 py-2 text-xs font-medium text-[#1f2119] transition hover:bg-[#faf8f5]"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="text-center text-xs text-[#8b8679]">
          Showing {visible.length} of {orders.length} orders
        </div>
      )}

      {/* 4. Cancel Order Confirmation Modal Dialog */}
      {cancelModalOrder ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#e7e3da] bg-white p-6 shadow-xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-100 text-rose-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-playfair text-lg font-bold text-[#1f2119]">
                  Cancel Order
                </h3>
                <p className="text-xs text-[#8b8679]">
                  Order #{cancelModalOrder.orderNumber}
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-[#5e5a50]">
              Are you sure you want to cancel this order? Any reserved inventory
              will be released back to the store. This action cannot be reversed.
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setCancelModalOrder(null)}
                disabled={Boolean(busyId)}
                className="rounded-xl border border-[#d6cfc2] bg-white px-4 py-2 text-xs font-medium text-[#4a473e] transition hover:bg-[#faf8f5] disabled:opacity-50"
              >
                No, Keep Order
              </button>
              <button
                type="button"
                onClick={confirmCancelOrder}
                disabled={Boolean(busyId)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-rose-700 disabled:opacity-50"
              >
                {busyId ? (
                  <>
                    <RotateCcw className="h-3.5 w-3.5 animate-spin" />
                    <span>Cancelling…</span>
                  </>
                ) : (
                  <span>Yes, Cancel Order</span>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
