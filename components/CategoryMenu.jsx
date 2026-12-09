"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Menu, X } from "lucide-react";

const CATEGORIES = ["Perfumes", "Shoes", "Bags", "Watches", "Accessories"];

export default function CategoryMenu() {
  const [open, setOpen] = useState(false);

  // Escape se band + sidebar khula ho to peeche ka page scroll na ho
  useEffect(() => {
    if (!open) return;

    function onKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      {/* 3-lines icon */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open categories"
        aria-expanded={open}
        className="grid h-10 w-10 place-items-center rounded-full text-[#0f0f0f] transition hover:bg-white/60"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/*
        Navbar par backdrop-blur laga hai, jo fixed bachon ko navbar ke andar
        band kar deta hai. Is liye sidebar ko portal se body mein render karte
        hain taake woh poori screen ki height le sake.
      */}
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            {/* background dim — bahar click par band */}
            <div
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-[90] bg-black/40"
            />

            {/* chota sidebar, left se */}
            <aside
              role="dialog"
              aria-modal="true"
              aria-label="Categories"
              className="fixed left-0 top-0 z-[100] flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto bg-[#fdfcf9] p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#8b8679]">
                  Categories
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close categories"
                  className="grid h-8 w-8 place-items-center rounded-full text-[#1f2119] transition hover:bg-[#efeae0]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="mt-6 flex flex-col">
                <Link
                  href="/shop"
                  onClick={() => setOpen(false)}
                  className="border-b border-[#efeae0] py-3 text-sm uppercase tracking-[0.12em] text-[#1f2119] transition hover:text-[#7c6759]"
                >
                  All
                </Link>

                {CATEGORIES.map((c) => (
                  <Link
                    key={c}
                    href={`/shop?category=${encodeURIComponent(c)}`}
                    onClick={() => setOpen(false)}
                    className="border-b border-[#efeae0] py-3 text-sm uppercase tracking-[0.12em] text-[#1f2119] transition hover:text-[#7c6759]"
                  >
                    {c}
                  </Link>
                ))}
              </nav>
            </aside>
          </>,
          document.body
        )}
    </>
  );
}
