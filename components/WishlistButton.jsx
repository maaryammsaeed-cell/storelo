"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { useWishlist } from "@/components/WishlistProvider";
import Link from "next/link";
export default function WishlistButton({
  productId,
  productTitle,
  className = "",
}) {
  const { productIds, pendingIds, isLoaded, updateWishlist } = useWishlist();
  const [error, setError] = useState("");
  const id = String(productId || "");
  const isSaved = productIds.includes(id);
  const isPending = pendingIds.includes(id);

  async function handleClick(event) {
    event.preventDefault();
    event.stopPropagation();
    setError("");

    try {
      await updateWishlist(id);
    } catch (requestError) {
      console.error("Unable to update wishlist", requestError);
      setError("Wishlist update nahi hui. Dobara try karein.");
    }
  }

  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        onClick={handleClick}
        disabled={!id || isPending}
        aria-busy={!isLoaded || isPending}
        aria-label={
          isSaved
            ? `Remove ${productTitle} from wishlist`
            : `Add ${productTitle} to wishlist`
        }
        aria-pressed={isSaved}
        title={isSaved ? "Remove from wishlist" : "Add to wishlist"}
        className="grid h-10 w-10 place-items-center rounded-full bg-white/95 text-[#A86B74] shadow-sm transition hover:scale-105 hover:bg-white disabled:cursor-wait disabled:opacity-70"
      >
        <Heart
          aria-hidden="true"
          className="h-5 w-5"
          fill={isSaved ? "currentColor" : "none"}
          strokeWidth={1.8}
        />
      </button>
      {error ? (
        <span
          role="alert"
          className="absolute right-0 top-full mt-1 w-max max-w-56 rounded bg-[#2C2523] px-2 py-1 text-[11px] text-white shadow"
        >
          {error}
        </span>
      ) : null}
    </div>
  );
}
export function WishlistNavLink() {
  const { productIds } = useWishlist();
  const count = productIds.length;

  return (
    <Link
      href="/account/wishlist"
      aria-label={count > 0 ? `Wishlist, ${count} items` : "Wishlist"}
      className="relative grid h-10 w-10 place-items-center rounded-full text-[#0f0f0f] transition hover:bg-white/60"
    >
      <Heart className="h-5 w-5" />
      {count > 0 && (
        <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#b91c1c] px-1 text-[10px] font-semibold text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}