"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

export default function NewHero({ banners = [] }) {
  const slides = banners.filter((b) => b.active !== false && b.image);
  const count = slides.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  // ── Auto slide ──
  useEffect(() => {
    if (count <= 1 || paused) return;

    const id = setInterval(() => {
      setIndex((i) => (i + 1) % count);
    }, 1000); // 1 second

    return () => clearInterval(id);
  }, [count, paused, index]); // index = arrow click par timer reset

  if (count === 0) {
    return <section className="min-h-[85vh] w-full bg-[#F3EADF]" />;
  }

  const slide = slides[index];
  const go = (dir) => setIndex((i) => (i + dir + count) % count);

  return (
    <section
      className="relative h-[85vh] w-full overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <Image
        key={slide.image}
        src={slide.image}
        alt={slide.title || "Banner"}
        fill
        priority={index === 0}
        sizes="100vw"
        className="object-cover transition-opacity duration-500"
      />

      <div className="absolute inset-0 bg-black/25" />
<div className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-1/2 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-2 px-6 pb-5 text-center text-white sm:pb-7">
  {slide.title ? (
    <h1 className="font-playfair text-3xl uppercase tracking-wide sm:text-5xl">
      {slide.title}
    </h1>
  ) : null}

  {slide.subtitle ? (
    <p className="text-xs uppercase tracking-[0.35em] text-white/90 sm:text-sm">
      {slide.subtitle}
    </p>
  ) : null}

  {slide.link ? (
    <Link
      href={slide.link}
      className="mt-2 rounded-full border border-white/70 px-6 py-2 text-xs uppercase tracking-widest text-white transition hover:bg-white hover:text-black"
    >
      Shop Now
    </Link>
  ) : null}
</div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous banner"
            className="absolute left-4 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/30 text-2xl text-white hover:bg-black/50"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next banner"
            className="absolute right-4 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/30 text-2xl text-white hover:bg-black/50"
          >
            ›
          </button>

          {/* Dots (optional) */}
          <div className="absolute right-6 top-6 z-10 flex gap-2">
            {slides.map((s, i) => (
              <button
                key={s.image}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Go to banner ${i + 1}`}
                className={`h-2 w-2 rounded-full transition ${
                  i === index ? "bg-white" : "bg-white/40"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}