"use client";

import { formatPrice, formatPriceShort } from "@/lib/format";
import { useCurrency } from "@/lib/useCurrency";
import { getStockState } from "@/lib/product";
import { useStoreSettings } from "@/lib/useStoreSettings";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

const ITEMS_PER_PAGE = 8;

const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "available", label: "In Stock" },
  { value: "low_stock", label: "Low Stock" },
  { value: "backorder", label: "Backorder" },
  { value: "out_of_stock", label: "Out of Stock" },
];

const STATUS_STYLES = {
  available: {
    badge: "bg-emerald-100 text-emerald-700",
    dot: "bg-emerald-500",
    bar: "bg-emerald-400",
    text: "text-emerald-600",
  },
  low_stock: {
    badge: "bg-amber-100 text-amber-700",
    dot: "bg-amber-500",
    bar: "bg-amber-400",
    text: "text-amber-600",
  },
  backorder: {
    badge: "bg-amber-100 text-amber-700",
    dot: "bg-amber-500",
    bar: "bg-amber-400",
    text: "text-amber-600",
  },
  out_of_stock: {
    badge: "bg-rose-100 text-rose-700",
    dot: "bg-rose-500",
    bar: "bg-rose-400",
    text: "text-rose-600",
  },
  discontinued: {
    badge: "bg-stone-200 text-stone-700",
    dot: "bg-stone-500",
    bar: "bg-stone-400",
    text: "text-stone-700",
  },
  temporarily_unavailable: {
    badge: "bg-gray-100 text-gray-600",
    dot: "bg-gray-400",
    bar: "bg-gray-300",
    text: "text-gray-600",
  },
  preorder: {
    badge: "bg-sky-100 text-sky-700",
    dot: "bg-sky-500",
    bar: "bg-sky-400",
    text: "text-sky-700",
  },
  unavailable: {
    badge: "bg-slate-100 text-slate-700",
    dot: "bg-slate-400",
    bar: "bg-slate-300",
    text: "text-slate-600",
  },
};

export default function InventoryPage() {
  const currency = useCurrency();
  const { lowStockLimit, allowBackorder } = useStoreSettings();
  const stockOptions = useMemo(
    () => ({ lowStockLimit, allowBackorder }),
    [lowStockLimit, allowBackorder]
  );

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadInventory() {
      try {
        const response = await fetch("/api/inventory", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Unable to load inventory");
        }

        const data = await response.json();

        if (active) {
          setProducts(Array.isArray(data) ? data : []);
          setError("");
        }
      } catch {
        if (active) {
          setError(
            "We couldn't load inventory. Please check your internet connection and try again."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadInventory();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  function handleRefresh() {
    setLoading(true);
    setError("");
    setRefreshKey((value) => value + 1);
  }

  const summary = useMemo(() => {
    const counts = products.reduce(
      (result, product) => {
        const { state } = getStockState(product, stockOptions);
        if (state === "available") result.inStock += 1;
        if (state === "low_stock") result.lowStock += 1;
        if (state === "backorder") result.backorder += 1;
        if (state === "out_of_stock") result.outOfStock += 1;
        if (state === "unavailable") result.unavailable += 1;
        return result;
      },
      {
        inStock: 0,
        lowStock: 0,
        backorder: 0,
        outOfStock: 0,
        unavailable: 0,
      }
    );

    const totalUnits = products.reduce(
      (sum, product) => sum + Number(product.stock || 0),
      0
    );

    const inventoryValue = products.reduce(
      (sum, product) =>
        sum + Number(product.price || 0) * Number(product.stock || 0),
      0
    );

    return {
      total: products.length,
      ...counts,
      totalUnits,
      inventoryValue,
    };
  }, [products, stockOptions]);

  const healthPercent = summary.total
    ? Math.round((summary.inStock / summary.total) * 100)
    : 0;

  const lowPercent = summary.total
    ? (summary.lowStock / summary.total) * 100
    : 0;

  const donutBackground = summary.total
    ? `conic-gradient(#34d399 0% ${healthPercent}%, #fbbf24 ${healthPercent}% ${healthPercent + lowPercent
    }%, #fb7185 ${healthPercent + lowPercent}% 100%)`
    : "#f3e8ef";

  const stats = [
    {
      title: "Total Products",
      value: summary.total,
      hint: "SKUs in catalog",
      icon: BoxIcon,
      iconClass: "bg-pink-100 text-pink-600",
    },
    {
      title: "In Stock",
      value: summary.inStock,
      hint: "Healthy levels",
      icon: CheckIcon,
      iconClass: "bg-emerald-100 text-emerald-600",
    },
    {
      title: "Low Stock",
      value: summary.lowStock,
      hint: "Restock soon",
      icon: AlertIcon,
      iconClass: "bg-amber-100 text-amber-600",
    },
    {
      title: "Out of Stock",
      value: summary.outOfStock,
      hint: "Unavailable",
      icon: XIcon,
      iconClass: "bg-rose-100 text-rose-600",
    },
  ];

  const filteredProducts = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();

    return products.filter((product) => {
      const matchesSearch =
        (product.title || "").toLowerCase().includes(query) ||
        (product.category || "").toLowerCase().includes(query);

      const { state } = getStockState(product, stockOptions);
      const matchesStatus =
        selectedStatus === "all" || state === selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }, [products, searchQuery, selectedStatus, stockOptions]);

  const attentionList = useMemo(() => {
    return [...products]
      .filter(
        (product) =>
          product.stock !== null &&
          product.stock !== undefined &&
          Number(product.stock) <= lowStockLimit
      )
      .sort((a, b) => Number(a.stock) - Number(b.stock))
      .slice(0, 5);
  }, [products, lowStockLimit]);

  const categoryStats = useMemo(() => {
    const counts = products.reduce((acc, product) => {
      const category = product.category || "Other";
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {});

    const list = Object.entries(counts)
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);

    const max = Math.max(...list.map((item) => item.count), 1);

    return list.map((item) => ({
      ...item,
      percent: (item.count / max) * 100,
    }));
  }, [products]);

  const filterCounts = {
    all: summary.total,
    available: summary.inStock,
    low_stock: summary.lowStock,
    backorder: summary.backorder,
    out_of_stock: summary.outOfStock,
  };

  const totalPages =
    Math.ceil(filteredProducts.length / ITEMS_PER_PAGE) || 1;
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const currentItems = filteredProducts.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE
  );

  return (
    <section className="min-w-0 flex-1">
      {/* ---------- Hero ---------- */}
      <header className="admin-glass-card relative mb-6 overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-[#f7e6c8]/50 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/4 h-44 w-44 rounded-full bg-pink-200/40 blur-3xl" />

        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <span className="admin-glass-pill inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9a6b3f]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Stockroom
            </span>

            <h1 className="mt-4 font-playfair text-3xl leading-tight text-[#831843] sm:text-4xl">
              Inventory Management
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-[#9d6b82]">
              A live look at what&apos;s on your shelves — healthy stock, items
              that need a restock, and products that are sold out.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="admin-glass-pill rounded-full px-3 py-1 text-xs font-medium text-[#7c4a5e]">
                {summary.totalUnits.toLocaleString("en-US")} units on hand
              </span>
              <span className="admin-glass-pill rounded-full px-3 py-1 text-xs font-medium text-[#7c4a5e]">
                {formatPriceShort(summary.inventoryValue, currency, {
                  maximumFractionDigits: 0,
                })}{" "}
                stock value
              </span>
              <span className="rounded-full bg-emerald-50/80 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200/70 backdrop-blur">
                Live inventory
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={loading}
                className="admin-glass-pill inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#831843] disabled:opacity-60"
              >
                <RefreshIcon
                  className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                />
                Refresh stock
              </button>
              <Link
                href="/admin/inventory/manage"
                className="admin-glass-button inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium"
              >
                Manage Inventory
              </Link>
            </div>
          </div>

          {/* Donut + legend */}
          <div className="admin-glass-pill flex shrink-0 items-center gap-6 rounded-2xl p-4 sm:p-5">
            <div
              className="relative grid h-32 w-32 shrink-0 place-items-center rounded-full"
              style={{ background: donutBackground }}
              aria-hidden="true"
            >
              <div className="grid h-[104px] w-[104px] place-items-center rounded-full bg-white text-center">
                <div>
                  <p className="font-playfair text-2xl font-bold text-[#831843]">
                    {healthPercent}%
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-[#9d6b82]">
                    healthy
                  </p>
                </div>
              </div>
            </div>

            <ul className="space-y-2.5 text-sm">
              <LegendRow
                color="bg-emerald-400"
                label="In Stock"
                value={summary.inStock}
              />
              <LegendRow
                color="bg-amber-400"
                label="Low Stock"
                value={summary.lowStock}
              />
              <LegendRow
                color="bg-rose-400"
                label="Out of Stock"
                value={summary.outOfStock}
              />
              <LegendRow
                color="bg-amber-400"
                label="Backorder"
                value={summary.backorder}
              />
            </ul>
          </div>
        </div>
      </header>

      {/* ---------- KPI strip ---------- */}
      <div className="admin-glass-card mb-6 grid grid-cols-2 overflow-hidden sm:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article
              key={stat.title}
              className="border-b border-white/50 p-4 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0 sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9d6b82]">
                  {stat.title}
                </p>
                <span
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${stat.iconClass}`}
                >
                  <Icon />
                </span>
              </div>

              <p className="mt-2 text-2xl font-bold text-[#831843] sm:text-3xl">
                {loading ? "—" : stat.value}
              </p>
              <p className="mt-0.5 text-[11px] text-[#9d6b82]">{stat.hint}</p>
            </article>
          );
        })}
      </div>

      {/* ---------- Toolbar ---------- */}
      <div className="admin-glass-card mb-6 flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <SearchIcon className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9d6b82]" />
          <input
            type="text"
            placeholder="Search by product or category..."
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              setCurrentPage(1);
            }}
            className="admin-glass-input w-full rounded-full py-2.5 pl-11 pr-4 text-sm text-[#3f1d2e] outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((filter) => {
            const active = selectedStatus === filter.value;

            return (
              <button
                key={filter.value}
                type="button"
                onClick={() => {
                  setSelectedStatus(filter.value);
                  setCurrentPage(1);
                }}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition ${active
                    ? "admin-glass-button"
                    : "admin-glass-pill text-pink-700"
                  }`}
              >
                {filter.label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? "bg-white/20" : "bg-white text-[#9d6b82]"
                    }`}
                >
                  {filterCounts[filter.value]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ---------- Content ---------- */}
      {loading ? (
        <div className="admin-glass-card space-y-3 p-5">
          {[...Array(6)].map((_, index) => (
            <div
              key={index}
              className="h-12 animate-pulse rounded-xl bg-white/45"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50/90 p-5 text-sm text-red-700 backdrop-blur">
          <p className="font-semibold">{error}</p>
          <button
            type="button"
            onClick={handleRefresh}
            className="admin-glass-pill mt-3 px-4 py-2 text-xs font-semibold text-red-700"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          {/* Table */}
          <div className="admin-glass-card overflow-hidden">
            {filteredProducts.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-lg font-medium text-[#831843]">
                  No products match your search
                </p>
                <p className="mt-1 text-sm text-[#9d6b82]">
                  Try a different search or select another stock filter.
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
              <>
                <div className="hidden md:block">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-sm">
                      <thead className="border-b border-white/60 bg-white/40 text-[#831843]">
                        <tr>
                          {["Product", "Price", "Rating", "Stock", "Status"].map(
                            (heading) => (
                              <th
                                key={heading}
                                className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider"
                              >
                                {heading}
                              </th>
                            )
                          )}
                        </tr>
                      </thead>

                      <tbody>
                        {currentItems.map((product) => {
                          const stockState = getStockState(product, stockOptions);
                          const statusStyle =
                            STATUS_STYLES[stockState.state] ||
                            STATUS_STYLES.unavailable;
                          const stock = stockState.stock;
                          const barWidth = Number.isFinite(stock)
                            ? Math.min(Math.max(stock, 0), 100)
                            : 0;

                          return (
                            <tr
                              key={product.id}
                              className="border-b border-white/50 transition last:border-0 hover:bg-white/35"
                            >
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                  <img
                                    src={product.image}
                                    alt={product.title}
                                    loading="lazy"
                                    className="h-11 w-11 shrink-0 rounded-xl border border-[#f0e2d0] bg-white object-contain p-1"
                                    onError={(event) => {
                                      event.currentTarget.src =
                                        "/images/products/tshirt.jpg";
                                    }}
                                  />
                                  <div className="min-w-0">
                                    <p
                                      className="max-w-[220px] truncate font-medium text-[#5b2b3d]"
                                      title={product.title}
                                    >
                                      {product.title}
                                    </p>
                                    <p className="mt-0.5 text-[11px] capitalize text-[#9d6b82]">
                                      {product.category}
                                    </p>
                                  </div>
                                </div>
                              </td>

                              <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#831843]">
                                {formatPrice(product.price, currency)}
                              </td>

                              <td className="whitespace-nowrap px-4 py-3 text-[#7c4a5e]">
                                <span className="text-amber-500">★</span>{" "}
                                {Number(product.rating?.rate || 0).toFixed(1)}
                                <span className="ml-1 text-[11px] text-[#9d6b82]">
                                  ({product.rating?.count || 0})
                                </span>
                              </td>

                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2.5">
                                  <span
                                    className={`w-8 text-right font-semibold ${statusStyle.text}`}
                                  >
                                    {stock ?? "—"}
                                  </span>
                                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-pink-50">
                                    <div
                                      className={`h-full rounded-full ${statusStyle.bar}`}
                                      style={{ width: `${barWidth}%` }}
                                    />
                                  </div>
                                </div>
                              </td>

                              <td className="px-4 py-3">
                                <span
                                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ${statusStyle.badge}`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`}
                                  />
                                  {stockState.label}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Mobile cards */}
                <div className="divide-y divide-white/50 md:hidden">
                  {currentItems.map((product) => {
                    const stockState = getStockState(product, stockOptions);
                    const statusStyle =
                      STATUS_STYLES[stockState.state] ||
                      STATUS_STYLES.unavailable;

                    return (
                      <div key={product.id} className="space-y-3 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <img
                              src={product.image}
                              alt={product.title}
                              loading="lazy"
                              className="h-11 w-11 shrink-0 rounded-xl border border-[#f0e2d0] bg-white object-contain p-1"
                              onError={(event) => {
                                event.currentTarget.src =
                                  "/images/products/tshirt.jpg";
                              }}
                            />
                            <div className="min-w-0">
                              <p
                                className="truncate text-sm font-semibold text-[#831843]"
                                title={product.title}
                              >
                                {product.title}
                              </p>
                              <p className="mt-0.5 truncate text-xs capitalize text-[#9d6b82]">
                                {product.category}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ${statusStyle.badge}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`}
                            />
                            {stockState.label}
                          </span>
                        </div>

                        <dl className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <dt className="text-[#9d6b82]">Price</dt>
                            <dd className="mt-0.5 font-semibold text-[#3f1d2e]">
                              {formatPrice(product.price, currency)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#9d6b82]">Stock</dt>
                            <dd
                              className={`mt-0.5 font-semibold ${statusStyle.text}`}
                            >
                              {stockState.stock ?? "—"}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#9d6b82]">Rating</dt>
                            <dd className="mt-0.5 text-[#3f1d2e]">
                              <span className="text-amber-500">★</span>{" "}
                              {Number(product.rating?.rate || 0).toFixed(1)}
                              <span className="ml-1 text-[11px] text-[#9d6b82]">
                                ({product.rating?.count || 0})
                              </span>
                            </dd>
                          </div>
                        </dl>
                      </div>
                    );
                  })}
                </div>

                {/* Pagination */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/60 px-4 py-3">
                  <p className="text-xs text-[#9d6b82]">
                    Showing {startIndex + 1}–
                    {Math.min(
                      startIndex + ITEMS_PER_PAGE,
                      filteredProducts.length
                    )}{" "}
                    of {filteredProducts.length}
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentPage((page) => Math.max(1, page - 1))
                      }
                      disabled={currentPage === 1}
                      className="admin-glass-pill rounded-full px-3 py-1.5 text-xs font-medium text-[#831843] disabled:opacity-40"
                    >
                      Previous
                    </button>

                    <span className="text-xs text-[#9d6b82]">
                      {currentPage} / {totalPages}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        setCurrentPage((page) =>
                          Math.min(totalPages, page + 1)
                        )
                      }
                      disabled={currentPage >= totalPages}
                      className="admin-glass-pill rounded-full px-3 py-1.5 text-xs font-medium text-[#831843] disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Side panels */}
          <aside className="space-y-5">
            <section className="admin-glass-card p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#831843]">
                  Needs Attention
                </h2>
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                  {summary.lowStock + summary.outOfStock + summary.backorder}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#9d6b82]">
                Lowest stock items — restock these first.
              </p>

              {attentionList.length === 0 ? (
                <p className="admin-glass-input mt-4 p-3 text-xs text-[#9d6b82]">
                  Everything is well stocked.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {attentionList.map((product) => {
                    const stockState = getStockState(product, stockOptions);
                    const statusStyle =
                      STATUS_STYLES[stockState.state] ||
                      STATUS_STYLES.unavailable;
                    const stock = stockState.stock;

                    return (
                      <li
                        key={product.id}
                        className="admin-glass-input flex items-center gap-3 p-2.5"
                      >
                        <img
                          src={product.image}
                          alt={product.title}
                          loading="lazy"
                          className="h-9 w-9 shrink-0 rounded-lg bg-white object-contain p-0.5"
                          onError={(event) => {
                            event.currentTarget.src =
                              "/images/products/tshirt.jpg";
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            className="truncate text-xs font-medium text-[#5b2b3d]"
                            title={product.title}
                          >
                            {product.title}
                          </p>
                          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-pink-100">
                            <div
                              className={`h-full rounded-full ${statusStyle.bar}`}
                              style={{
                                width: `${Math.min(Math.max(stock, 0), 10) * 10}%`,
                              }}
                            />
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusStyle.badge}`}
                        >
                          {stockState.label}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="admin-glass-card p-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#831843]">
                Top Categories
              </h2>
              <p className="mt-1 text-xs text-[#9d6b82]">
                Where most of your catalog sits.
              </p>

              <div className="mt-4 space-y-3">
                {categoryStats.map((item) => (
                  <div key={item.category}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                      <span className="truncate capitalize text-[#5b2b3d]">
                        {item.category}
                      </span>
                      <span className="font-semibold text-[#831843]">
                        {item.count}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-pink-50">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#e7b7c8] to-[#831843]"
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </div>
      )}
    </section>
  );
}

/* ---------- Small helpers ---------- */

function LegendRow({ color, label, value }) {
  return (
    <li className="flex items-center gap-2.5 text-xs">
      <span className={`h-2 w-2 rounded-full ${color}`} />
      <span className="text-[#7c4a5e]">{label}</span>
      <span className="ml-auto font-semibold text-[#831843]">{value}</span>
    </li>
  );
}

/* ---------- Icons ---------- */

function IconBase({ children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function BoxIcon() {
  return (
    <IconBase>
      <path d="m21 8-9-5-9 5 9 5 9-5Z" />
      <path d="M3 8v8l9 5 9-5V8" />
      <path d="M12 13v8" />
    </IconBase>
  );
}

function CheckIcon() {
  return (
    <IconBase>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </IconBase>
  );
}

function AlertIcon() {
  return (
    <IconBase>
      <path d="M12 3 2 21h20L12 3Z" />
      <path d="M12 9v5M12 18h.01" />
    </IconBase>
  );
}

function XIcon() {
  return (
    <IconBase>
      <circle cx="12" cy="12" r="9" />
      <path d="m9 9 6 6M15 9l-6 6" />
    </IconBase>
  );
}

function SearchIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function RefreshIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M20 11a8 8 0 1 0-2.3 6.3" />
      <path d="M20 4v7h-7" />
    </svg>
  );
}
