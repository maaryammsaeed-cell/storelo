"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/useCart";

// Cart icon + count badge. Sirf yeh chhota hissa client par chalta hai,
// baaki navbar server component hi rehta hai.
export default function CartLink() {
  const { count } = useCart();

  return (
    <Link
      href="/cart"
      aria-label={count > 0 ? `View cart, ${count} items` : "View cart"}
      className="relative grid h-10 w-10 place-items-center rounded-full text-[#0f0f0f] transition hover:bg-white/60"
    >
      <ShoppingBag className="h-5 w-5" />

      {count > 0 ? (
        <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#b91c1c] px-1 text-[10px] font-semibold leading-none text-white">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}
