"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getStockState } from "@/lib/product";

export default function NewInSection({
  limit = 6,
  lowStockLimit,
  allowBackorder,
}) {
  const [products, setProducts] = useState(null); // null = loading
  const [paused, setPaused] = useState(false);
  const trackRef = useRef(null);

  // ── Data ──
  useEffect(() => {
    let alive = true;

    fetch("/api/products")
      .then((r) => r.json())
      .then((data) => {
        if (alive) setProducts(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (alive) setProducts([]);
      });

    return () => {
      alive = false;
    };
  }, []);

  const catalog = (products || []).filter((p) => {
    // Exclusive products New In mein na aayein
    if (p.showInHero === true) return false;

    const state = getStockState(p, { lowStockLimit, allowBackorder }).state;

    // Sirf available / low stock / preorder
    return (
      state === "available" || state === "low_stock" || state === "preorder"
    );
  });

  // Admin ne jo products "New In" ke liye chune hain.
  // ⚠️ Field ka naam apne product schema ke mutabiq badal lein.
  const picked = catalog.filter((p) => p.showInNewIn === true);

  const list = picked.length
    ? [...picked].sort(
        (a, b) => Number(a.newInOrder || 0) - Number(b.newInOrder || 0)
      )
    : catalog.slice(0, limit);

  const tiles = list
    .filter((p) => p.image) // image na ho to next/image crash karta hai
    .slice(0, limit)
    .map((p) => ({
      id: p.id || p._id,
      image: p.image,
      label: p.title || p.category,
      href: "/shop",
    }));

  // ── Arrows ──
  const slide = (dir) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth, behavior: "smooth" });
  };

  // ── Auto slide ──
  useEffect(() => {
    const el = trackRef.current;
    if (!el || paused || tiles.length <= 1) return;

    const id = setInterval(() => {
      const max = el.scrollWidth - el.clientWidth;
      if (el.scrollLeft >= max - 8) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        el.scrollBy({ left: el.clientWidth, behavior: "smooth" });
      }
    }, 3500);

    return () => clearInterval(id);
  }, [paused, tiles.length]);

  // ── States ──
  if (products === null) {
    return <section className="h-[420px] animate-pulse bg-[#F3EADF]" />;
  }

  if (tiles.length === 0) return null;

  return (
    <section className="bg-[#F3EADF] px-5 py-16 sm:px-8 lg:py-20">
      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[280px_1fr] lg:gap-16">
        {/* Left: text */}
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-[#7A6F6B]">
            450+ Items
          </p>

          <h2 className="mt-3 font-playfair text-4xl uppercase leading-tight tracking-tight text-[#2C2523] sm:text-5xl">
            New In
          </h2>

          <p className="mt-5 text-sm leading-7 text-[#7A6F6B]">
            Refresh your wardrobe with this week&apos;s new arrivals. Discover
            the latest trends, collection highlights, and key pieces for the
            season.
          </p>

          <a
            href="#products"
            className="mt-6 inline-block border-b border-[#2C2523] pb-1 text-[11px] uppercase tracking-[0.25em] text-[#2C2523]"
          >
            Shop Now
          </a>
        </div>

        {/* Right: slider */}
        <div
          className="relative"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <div
            ref={trackRef}
            className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {tiles.map((tile) => (
              <Link
                key={tile.id}
                href={tile.href}
                className="group w-full shrink-0 snap-start sm:w-[calc(33.333%-0.67rem)]"
              >
                <div className="relative aspect-[3/4] overflow-hidden bg-[#e9e1d7]">
                  <Image
                    src={tile.image}
                    alt={tile.label}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>

                <p
  title={tile.label}
  className="mt-4 line-clamp-2 text-center text-[11px] uppercase tracking-[0.25em] text-[#2C2523]"
>
  {tile.label}
</p>
              </Link>
            ))}
          </div>

          {tiles.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => slide(-1)}
                aria-label="Previous"
                className="absolute -left-4 top-1/3 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white text-xl shadow md:grid"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => slide(1)}
                aria-label="Next"
                className="absolute -right-4 top-1/3 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white text-xl shadow md:grid"
              >
                ›
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}