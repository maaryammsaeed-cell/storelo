"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

import { useCart } from "@/lib/useCart";

// ─────────────────────────────────────────
// SINGLE PRODUCT CARD (Wall view)
// ─────────────────────────────────────────
function SpotlightCard({ product, index, isSelected, onSelect, dimmed }) {
  const cardRef = useRef(null);
  const [light, setLight] = useState({ x: "50%", y: "30%", visible: false });
  const [tilt, setTilt] = useState({ x: 0, y: 0, lift: 0 });

  function handleMouseMove(e) {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;

    const px = (e.clientX - rect.left) / rect.width; // 0 → 1
    const py = (e.clientY - rect.top) / rect.height; // 0 → 1

    setTilt({
      x: (0.5 - py) * 22, // up-down tilt
      y: (px - 0.5) * 22, // left-right tilt
      lift: 26, // card moves toward the cursor
    });

    setLight({
      x: `${e.clientX - rect.left}px`,
      y: `${e.clientY - rect.top}px`,
      visible: true,
    });
  }

  return (
    <motion.div
      ref={cardRef}
      layoutId={`product-${product.id}`} // required for the 3D transition
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        setLight((p) => ({ ...p, visible: false }));
        setTilt({ x: 0, y: 0, lift: 0 });
      }}
      onClick={() => onSelect(product)}
      animate={{
        scale: isSelected ? 1.08 : 1,
        filter: dimmed ? "brightness(0.25)" : "brightness(1)",
        zIndex: isSelected ? 10 : 1,
      }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="relative w-[72vw] max-w-[250px] max-sm:shrink-0 snap-center cursor-pointer overflow-hidden rounded-2xl border border-white/10 min-h-[320px] sm:w-auto sm:min-h-[420px] sm:min-w-[130px] sm:max-w-[210px] sm:flex-1"
      style={{
        background: "linear-gradient(180deg, #1c1c1c 0%, #0d0d0d 100%)",
        perspective: "1100px",
      }}
    >
      <div
        className="h-full w-full transition-transform duration-150 ease-out"
        style={{
          transform: `translateZ(${tilt.lift}px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          transformStyle: "preserve-3d",
          willChange: "transform",
        }}
      >
        {/* Mouse spotlight */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: light.visible ? 1 : 0,
            background: `radial-gradient(circle 180px at ${light.x} ${light.y}, rgba(255,210,120,0.28) 0%, transparent 70%)`,
          }}
        />

        {/* Ceiling glow */}
        <div
          className="pointer-events-none absolute left-1/2 top-0 h-28 w-28 -translate-x-1/2"
          style={{
            background:
              "radial-gradient(ellipse at top, rgba(255,220,100,0.2) 0%, transparent 70%)",
          }}
        />

        {/* Image */}
        <div
          className="flex h-full flex-col items-center justify-center px-0 py-8"
          style={{ transformStyle: "preserve-3d" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.image}
            alt={product.title}
            className="mx-auto h-44 w-auto max-w-full object-contain sm:h-64"
            style={{
              transform: "translateZ(70px)",
              filter: `drop-shadow(${-tilt.y * 1.2}px ${tilt.x * 1.2 + 24}px 45px rgba(0,0,0,0.95))`,
            }}
            onError={(e) => {
              e.currentTarget.src = "/images/products/tshirt.jpg";
            }}
          />
          <div className="mt-4 px-3 text-center sm:mt-5" style={{ transform: "translateZ(40px)" }}>
            <p className="text-[10px] uppercase tracking-widest text-white/30">
              No.{String(index + 1).padStart(2, "0")}
            </p>
            <p className="mt-1 line-clamp-2 text-sm font-light text-white/70">{product.title}</p>
          </div>
        </div>

        {/* Bottom shimmer */}
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────
// DETAIL VIEW (BASALTE style)
// ─────────────────────────────────────────
function DetailView({ product, products, currentIndex, onClose, onNavigate }) {
  const { addToCart } = useCart();
  const total = products.length;
  const [cartState, setCartState] = useState(""); // "" | "adding" | "added"
  const [cartError, setCartError] = useState("");

  async function handleAddToCart() {
    setCartError("");

    try {
      setCartState("adding");
      await addToCart(String(product.id), 1);
      setCartState("added");
      setTimeout(() => setCartState(""), 2000);
    } catch (err) {
      setCartState("");
      setCartError(
        err?.message === "PRODUCT_NOT_FOUND"
          ? "This product is no longer available in the store."
          : err?.message || "Could not add this item to your bag."
      );
    }
  }

  return (
    <motion.div
      key="detail-view"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="fixed inset-0 z-[60] flex flex-col overflow-y-auto md:absolute md:z-40 md:flex-row"
      style={{ background: "#080808" }}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-4 top-[4.75rem] z-50 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/50 text-xl leading-none text-white/80 md:hidden"
      >
        ×
      </button>

      {/* ── LEFT SIDE: Description ── */}
      <motion.div
        initial={{ x: -60, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: -60, opacity: 0 }}
        transition={{ duration: 0.5, delay: 0.15, ease: "easeOut" }}
        className="order-2 flex w-full flex-col justify-center px-5 pb-10 pt-2 md:order-1 md:w-2/5 md:px-14 md:py-12"
      >
        {/* Subtitle / Brand */}
        {product.subtitle && (
          <p className="mb-3 text-xs uppercase tracking-[0.3em] text-white/35">
            {product.subtitle}
          </p>
        )}

        {/* Product Name */}
        <h1 className="text-3xl font-extralight leading-tight text-white md:text-5xl">
          {product.title}
        </h1>

        {/* Description */}
        {product.description && (
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/50">
            {product.description}
          </p>
        )}

        {/* Price */}
        <p className="mt-6 text-2xl font-light tracking-wide text-white md:mt-8 md:text-3xl">
          Rs.{" "}
          <span className="font-semibold">
            {Number(product.price).toLocaleString()}
          </span>
        </p>

        {/* Add to Bag Button */}
        <button
          onClick={handleAddToCart}
          disabled={cartState === "adding"}
          className="mt-6 w-full border border-white/30 px-8 py-3 text-sm uppercase tracking-widest text-white transition hover:bg-white hover:text-black disabled:opacity-50 md:w-fit"
        >
          {cartState === "adding"
            ? "Adding..."
            : cartState === "added"
            ? "Added to Bag ✓"
            : "Add to Bag →"}
        </button>

        {cartError && (
          <p className="mt-3 max-w-sm text-xs leading-relaxed text-red-400">
            {cartError}
          </p>
        )}

        {/* Back to Wall */}
        <button
          onClick={onClose}
          className="mt-8 w-fit text-xs uppercase tracking-[0.25em] text-white/30 transition hover:text-white/60"
        >
          ← Back to the Wall
        </button>

        {/* Arrows + Counter */}
        <div className="mt-10 flex items-center gap-6">
          <button
            onClick={() => onNavigate(-1)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/50 transition hover:border-white/60 hover:text-white"
          >
            ‹
          </button>
          <span className="text-sm text-white/30">
            {String(currentIndex + 1).padStart(2, "0")} /{" "}
            {String(total).padStart(2, "0")}
          </span>
          <button
            onClick={() => onNavigate(1)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/50 transition hover:border-white/60 hover:text-white"
          >
            ›
          </button>
        </div>
      </motion.div>

      {/* ── RIGHT SIDE: Product Image (3D style) ── */}
      <div className="relative order-1 flex w-full items-center justify-center px-6 pb-2 pt-16 md:order-2 md:w-3/5 md:px-0 md:py-0">
        {/* Background glow */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(255,220,100,0.07) 0%, transparent 65%)",
          }}
        />

        {/* Animated Product Image — layoutId gives the 3D transition */}
        <motion.div
          layoutId={`product-${product.id}`}
          className="relative z-10"
          style={{ perspective: "1000px" }}
        >
          <motion.img
            src={product.image}
            alt={product.title}
            initial={{ rotateY: -15, scale: 0.85 }}
            animate={{ rotateY: 0, scale: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="max-h-[220px] w-auto object-contain sm:max-h-[320px] md:max-h-[560px]"
            style={{
              filter: "drop-shadow(0 40px 80px rgba(0,0,0,0.95))",
              transformStyle: "preserve-3d",
            }}
            onError={(e) => {
              e.currentTarget.src = "/images/products/tshirt.jpg";
            }}
          />
        </motion.div>
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────
export default function ExclusiveSale() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIndex, setSelectedIndex] = useState(null);

  useEffect(() => {
    fetch("/api/exclusive-sale")
      .then((r) => r.json())
      .then((data) => setProducts(Array.isArray(data) ? data : []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  const selected = selectedIndex !== null ? products[selectedIndex] : null;

  // Navigate prev/next
  function navigate(dir) {
    setSelectedIndex((prev) => {
      const next = prev + dir;
      if (next < 0) return products.length - 1;
      if (next >= products.length) return 0;
      return next;
    });
  }

  if (loading) {
    return (
      <div className="flex min-h-[500px] items-center justify-center bg-[#0a0a0a]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white/60" />
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex min-h-[500px] items-center justify-center bg-[#0a0a0a]">
        <p className="text-sm text-white/30">No products available.</p>
      </div>
    );
  }

  return (
    <section className="relative overflow-hidden bg-[#0a0a0a] sm:min-h-[580px]">
      {/* Top glow */}
      <div className="pointer-events-none absolute left-0 right-0 top-0 h-24 bg-gradient-to-b from-white/5 to-transparent" />

      {/* Phone heading sits above the cards so it does not cover them */}
      <div className="relative z-10 px-5 pb-1 pt-8 sm:hidden">
        <p className="text-[10px] uppercase tracking-[0.28em] text-white/35">
          Swipe · Tap to open
        </p>
        <p className="mt-1 text-2xl font-extralight text-white/70">
          Our <em className="italic text-white/40">Exclusive Sale</em>
        </p>
      </div>

      {/* Wall View — Products */}
      <div className="relative z-10 flex items-stretch gap-3 overflow-x-auto px-5 py-6 snap-x snap-mandatory [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden sm:min-h-[580px] sm:justify-center sm:overflow-visible sm:px-6 sm:py-10">
        {products.map((product, i) => (
          <SpotlightCard
            key={product.id}
            product={product}
            index={i}
            isSelected={selectedIndex === i}
            onSelect={() => setSelectedIndex(i)}
            dimmed={selectedIndex !== null && selectedIndex !== i}
          />
        ))}
      </div>

      {/* Bottom hint text */}
      <AnimatePresence>
        {selectedIndex === null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute bottom-7 left-8 z-10 hidden select-none sm:block"
          >
            <p className="text-xs uppercase tracking-[0.3em] text-white/25">
              Hover to explore · Click to select
            </p>
            <p className="mt-1 text-3xl font-extralight text-white/60">
              Our <em className="italic text-white/40">Exclusive-Sale</em>
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Detail View Overlay */}
      <AnimatePresence>
        {selected && (
          <DetailView
            product={selected}
            products={products}
            currentIndex={selectedIndex}
            onClose={() => setSelectedIndex(null)}
            onNavigate={navigate}
          />
        )}
      </AnimatePresence>
    </section>
  );
}