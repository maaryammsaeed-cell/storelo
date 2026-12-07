"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useCurrency } from "@/lib/useCurrency";
import { useStoreSettings } from "@/lib/useStoreSettings";
import { formatPrice } from "@/lib/format";

const MAX_PRODUCTS = 6;

const EMPTY_FORM = {
  title: "",
  price: "",
  category: "",
  image: "/images/products/tshirt.jpg",
  stock: "",
  status: "active",
  allowBackorder: false,
  preorderReleaseDate: "",
  description: "",
};

const inputClass =
  "admin-glass-input w-full px-3.5 py-2.5 text-sm text-[#3f1d2e] placeholder:text-[#9d6b82]/75 outline-none";

export default function ExclusiveSalePage() {
  const currency = useCurrency();
  const { allowBackorder: storeAllowBackorder } = useStoreSettings();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [savingId, setSavingId] = useState("");
  const [query, setQuery] = useState("");
  const [orderDraft, setOrderDraft] = useState({});

  // Add Product form state
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/products", { cache: "no-store" });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      const data = await res.json();
      setProducts(Array.isArray(data) ? data : []);
      setError("");
    } catch {
      setError("Could not load products. Please refresh the page.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(""), 6000);
    return () => clearTimeout(timer);
  }, [error]);

  const selected = useMemo(
    () =>
      products
        .filter((p) => !p.deletedAt && p.showInHero === true)
        .sort((a, b) => Number(a.heroOrder || 0) - Number(b.heroOrder || 0)),
    [products]
  );

  const available = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => !p.deletedAt && p.showInHero !== true)
      .filter((p) => !q || (p.title || "").toLowerCase().includes(q))
      .sort((a, b) => (a.title || "").localeCompare(b.title || ""));
  }, [products, query]);

  async function patchProduct(id, body, successMessage) {
    setSavingId(id);
    setError("");
    try {
      const res = await fetch(`/api/admin/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not update the product.");
      setProducts((current) =>
        current.map((p) => (p.id === id ? { ...p, ...data } : p))
      );
      setMessage(successMessage);
    } catch (err) {
      setError(err.message || "Could not update the product.");
    } finally {
      setSavingId("");
    }
  }

  async function addToSale(product) {
    if (savingId) return;
    if (selected.length >= MAX_PRODUCTS) {
      setError(`You can show up to ${MAX_PRODUCTS} products in Exclusive Sale. Remove one first.`);
      return;
    }
    const nextOrder = selected.length
      ? Math.max(...selected.map((item) => Number(item.heroOrder) || 0)) + 1
      : 1;
    await patchProduct(product.id, { showInHero: true, heroOrder: nextOrder }, `"${product.title}" is now part of Exclusive Sale.`);
  }

  async function removeFromSale(product) {
    const ok = window.confirm(`Remove "${product.title}" from Exclusive Sale?`);
    if (!ok) return;
    await patchProduct(product.id, { showInHero: false }, `"${product.title}" was removed from Exclusive Sale.`);
  }

  function clearOrderDraft(id) {
    setOrderDraft((current) => { const copy = { ...current }; delete copy[id]; return copy; });
  }

  function changeOrder(product, value) {
    setOrderDraft((current) => ({ ...current, [product.id]: value }));
  }

  async function saveOrder(product) {
    const raw = orderDraft[product.id];
    if (raw === undefined) return;
    const next = Number(raw);
    if (!Number.isFinite(next) || next < 0) { clearOrderDraft(product.id); return; }
    if (next === Number(product.heroOrder || 0)) { clearOrderDraft(product.id); return; }
    await patchProduct(product.id, { heroOrder: next }, `Display order for "${product.title}" was updated.`);
    clearOrderDraft(product.id);
  }

  // ── Add Product form handlers ──
  function openAddForm() {
    setForm(EMPTY_FORM);
    setSelectedFile(null);
    setPreviewUrl("");
    setFormError("");
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setSelectedFile(null);
    setPreviewUrl("");
    setFormError("");
  }

  function changeField(event) {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    if (!form.title.trim()) { setFormError("Title is required."); return; }
    if (form.price === "" || Number(form.price) < 0) { setFormError("Price must be 0 or greater."); return; }
    if (form.stock !== "") {
      const stockValue = Number(form.stock);
      if (!Number.isFinite(stockValue) || stockValue < 0) { setFormError("Stock must be 0 or greater."); return; }
    }
    if (form.status === "preorder" && !form.preorderReleaseDate) {
      setFormError("A release date is required for preorder products."); return;
    }

    if (selected.length >= MAX_PRODUCTS) {
      setFormError(`Exclusive Sale is full (max ${MAX_PRODUCTS}). Remove one first.`);
      return;
    }

    setSaving(true);
    try {
      let finalImage = form.image || "/images/products/tshirt.jpg";

      if (selectedFile) {
        const uploadData = new FormData();
        uploadData.append("file", selectedFile);
        const uploadRes = await fetch("/api/admin/upload", { method: "POST", body: uploadData });
        const uploadJson = await uploadRes.json();
        if (!uploadRes.ok) throw new Error(uploadJson.error || "Image upload failed.");
        finalImage = uploadJson.url;
      }

      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title.trim(),
          price: Number(form.price),
          category: form.category.trim() || "General",
          image: finalImage,
          stock: form.stock === "" ? null : Number(form.stock),
          status: form.status,
          description: form.description.trim(),
          allowBackorder: storeAllowBackorder && form.allowBackorder === true,
          preorderReleaseDate: form.preorderReleaseDate || null,
          // Naya product khud hi Exclusive Sale mein add ho
          showInHero: true,
          heroOrder: selected.length
            ? Math.max(...selected.map((item) => Number(item.heroOrder) || 0)) + 1
            : 1,
          // Exclusive product New In mein na jaye
          showInNewIn: false,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to save.");

      await load();
      closeForm();
      setMessage("New product has been added to your catalog.");
    } catch (err) {
      setFormError(err.message || "Unable to save product. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="min-w-0 flex-1">

      {/* Header */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-pink-600">
            Homepage Section
          </p>
          <h1 className="font-playfair text-3xl text-[#831843] sm:text-4xl">
            EXCLUSIVE SALE
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#9d6b82]">
            Choose up to {MAX_PRODUCTS} products for the Exclusive Sale section. Lower order numbers appear first.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="admin-glass-pill rounded-full px-4 py-2 text-xs font-semibold text-pink-700">
            {selected.length} / {MAX_PRODUCTS} selected
          </span>
          <button
            type="button"
            onClick={openAddForm}
            className="admin-glass-button px-4 py-2 text-sm font-medium"
          >
            + Add Product
          </button>
        </div>
      </header>

      {/* Notifications */}
      {message ? (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </div>
      ) : null}

      {error ? (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {selected.length > MAX_PRODUCTS ? (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {selected.length} products are marked for Exclusive Sale, but only the first {MAX_PRODUCTS} appear on the landing page. Remove extras or adjust order.
        </div>
      ) : null}

      {/* ── Add Product Form ── */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="admin-glass-card mb-6 p-6"
        >
          <h2 className="mb-4 font-playfair text-xl text-[#831843]">New Product</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#7c4a5e]">Title *</label>
              <input name="title" value={form.title} onChange={changeField} placeholder="Hoodie" className={inputClass} />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#7c4a5e]">Price *</label>
              <input name="price" type="number" min="0" step="0.01" value={form.price} onChange={changeField} placeholder="125" className={inputClass} />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#7c4a5e]">Category</label>
              <input name="category" value={form.category} onChange={changeField} placeholder="Men / Women" className={inputClass} />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#7c4a5e]">Stock</label>
              <input name="stock" type="number" min="0" value={form.stock} onChange={changeField} placeholder="10" className={inputClass} />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#7c4a5e]">Description</label>
              <textarea name="description" value={form.description} onChange={changeField} rows={3} placeholder="Enter product description..." className={inputClass} />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#7c4a5e]">Status</label>
              <select name="status" value={form.status} onChange={changeField} className={inputClass}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="discontinued">Discontinued</option>
                <option value="preorder">Preorder</option>
                <option value="sale">Sale</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#7c4a5e]">Allow Backorder</label>
              <label className={`admin-glass-input flex items-center gap-2 px-3.5 py-2.5 text-sm ${storeAllowBackorder ? "text-[#3f1d2e]" : "cursor-not-allowed text-[#9d6b82] opacity-70"}`}>
                <input
                  type="checkbox"
                  checked={storeAllowBackorder && form.allowBackorder}
                  disabled={!storeAllowBackorder}
                  onChange={(e) => setForm((c) => ({ ...c, allowBackorder: e.target.checked }))}
                  className="h-4 w-4 accent-pink-600 disabled:cursor-not-allowed"
                />
                Allow orders when stock is 0
              </label>
            </div>

            {form.status === "preorder" ? (
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#7c4a5e]">Preorder Release Date *</label>
                <input name="preorderReleaseDate" type="date" value={form.preorderReleaseDate} onChange={changeField} className={inputClass} />
              </div>
            ) : null}

            {/* Image Upload */}
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#7c4a5e]">Product Image</label>
              <div className="flex flex-wrap items-center gap-4">
                {previewUrl ? (
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 border-pink-200 bg-pink-50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={previewUrl} alt="Preview" className="h-full w-full object-cover" />
                  </div>
                ) : null}
                <label className="admin-glass-button inline-flex cursor-pointer items-center gap-2 px-4 py-2.5 text-xs font-semibold">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  Choose Image
                  <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                </label>
                {selectedFile ? (
                  <span className="text-xs font-medium text-emerald-700">✓ {selectedFile.name}</span>
                ) : (
                  <span className="text-xs text-[#9d6b82]">No image chosen</span>
                )}
              </div>
            </div>

          </div>

          {formError ? (
            <p className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{formError}</p>
          ) : null}

          <div className="mt-5 flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="admin-glass-button px-5 py-2 text-sm font-medium disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Product"}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="admin-glass-pill px-5 py-2 text-sm font-medium text-[#831843]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* ── Selected products ── */}
      <div className="admin-glass-card mb-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/60 px-5 py-3.5">
          <div>
            <p className="text-sm font-semibold text-[#831843]">Products in Exclusive Sale</p>
            <p className="text-xs text-[#9d6b82]">Order changes are saved automatically when you leave the field.</p>
          </div>
          <span className="admin-glass-pill rounded-full px-3 py-1 text-xs font-medium text-pink-700">Max {MAX_PRODUCTS}</span>
        </div>

        {loading ? (
          <div className="animate-pulse space-y-3 p-4">
            {[...Array(3)].map((_, i) => <div key={i} className="h-10 rounded-xl bg-white/45" />)}
          </div>
        ) : selected.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-[#9d6b82]">
            No products in Exclusive Sale yet. Add from the list below.
          </p>
        ) : (
          <>
            <div className="hidden md:block">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-white/60 bg-white/40 text-[#831843]">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Order</th>
                      <th className="px-4 py-2.5 font-medium">Product</th>
                      <th className="px-4 py-2.5 font-medium">Price</th>
                      <th className="px-4 py-2.5 font-medium">Stock</th>
                      <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selected.map((product) => (
                      <tr key={product.id} className="border-b border-white/50 last:border-0 transition hover:bg-white/35">
                        <td className="px-4 py-3">
                          <input
                            type="number" min="0"
                            value={orderDraft[product.id] ?? product.heroOrder ?? 0}
                            onChange={(e) => changeOrder(product, e.target.value)}
                            onBlur={() => saveOrder(product)}
                            onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                            className="admin-glass-input w-20 px-2.5 py-1 text-sm text-[#3f1d2e] outline-none"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={product.image} alt={product.title} className="h-10 w-10 rounded-lg border border-white/80 object-cover" />
                            <span className="font-medium text-[#831843]">{product.title}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[#5b2b3d]">{formatPrice(product.price, currency)}</td>
                        <td className="px-4 py-3 text-[#5b2b3d]">{product.stock ?? "—"}</td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => removeFromSale(product)}
                              disabled={Boolean(savingId)}
                              className="admin-glass-pill px-3 py-1 text-xs font-medium text-rose-600 disabled:opacity-50"
                            >
                              {savingId === product.id ? "Removing..." : "Remove"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-white/50 md:hidden">
              {selected.map((product) => (
                <div key={product.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={product.image} alt={product.title} className="h-10 w-10 shrink-0 rounded-lg border border-white/80 object-cover" />
                      <p className="truncate text-sm font-semibold text-[#831843]" title={product.title}>
                        {product.title}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-[#831843]">
                      {formatPrice(product.price, currency)}
                    </span>
                  </div>

                  <dl className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-[#9d6b82]">Order</dt>
                      <dd className="mt-1">
                        <input
                          type="number" min="0"
                          value={orderDraft[product.id] ?? product.heroOrder ?? 0}
                          onChange={(e) => changeOrder(product, e.target.value)}
                          onBlur={() => saveOrder(product)}
                          onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                          className="admin-glass-input w-full px-2.5 py-1 text-sm text-[#3f1d2e] outline-none"
                        />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#9d6b82]">Stock</dt>
                      <dd className="mt-0.5 text-[#3f1d2e]">{product.stock ?? "—"}</dd>
                    </div>
                  </dl>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => removeFromSale(product)}
                      disabled={Boolean(savingId)}
                      className="flex-1 rounded-lg border border-white/70 bg-white/70 px-3 py-2 text-center text-xs font-semibold text-rose-600 transition hover:bg-white disabled:opacity-50"
                    >
                      {savingId === product.id ? "Removing..." : "Remove"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>



    </section>
  );
}
