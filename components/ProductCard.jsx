"use client";

import Link from "next/link";
import Image from "next/image";
import { formatPrice } from "@/lib/format";
import { getStockState } from "@/lib/product";
import WishlistButton from "@/components/WishlistButton";

const BADGE_CLASS = {
  available: "bg-[#2f6b3f]",
  low_stock: "bg-[#b7791f]",
  out_of_stock: "bg-[#b3453b]",
  discontinued: "bg-[#4b4b4b]",
  temporarily_unavailable: "bg-[#6b675e]",
  unavailable: "bg-[#6b675e]",
  preorder: "bg-[#1f2119]",
  backorder: "bg-[#b7791f]",
};

export default function ProductCard({
  product,
  currency,
  lowStockLimit,
  allowBackorder,
  href: hrefOverride,
}) {
  const stockState = getStockState(product, {
    lowStockLimit,
    allowBackorder,
  });

  // Agar parent ne href diya to wo, warna default product page
  const target = hrefOverride || `/products/${product.id || product._id}`;
  const badgeClass = BADGE_CLASS[stockState.state] || "bg-[#6b675e]";
  const showSaleBadge =
  (product.status === "sale" || product.oldPrice) &&
  stockState.canAddToCart;

  return (
    <article className="group">
      {/* Perspective Container */}
      <div className="relative aspect-[3/4] w-full [perspective:1000px]">
        {/* Flipper Wrapper */}
        <div className="relative h-full w-full transition-transform duration-700 [transform-style:preserve-3d] group-hover:[transform:rotateY(180deg)]">
          {/* FRONT SIDE */}
          <Link
            href={target}
            aria-label={`View ${product.title}`}
            className="absolute inset-0 overflow-hidden rounded-sm bg-[#f4f1ea] [backface-visibility:hidden]"
          >
            {showSaleBadge ? (
              <span className="absolute left-3 top-3 z-10 rounded-full bg-[#2C2523] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-white">
                Sale
              </span>
            ) : null}

            <span
              className={`absolute right-3 top-3 z-10 rounded-full px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-white ${badgeClass}`}
            >
              {stockState.label}
            </span>

            <Image
              src={product.image || "/images/products/tshirt.jpg"}
              alt={product.title || "Product"}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover"
            />
          </Link>

          {/* BACK SIDE */}
          <div className="absolute inset-0 flex flex-col justify-between rounded-sm bg-[#2C2523] p-5 text-white [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <div>
              <span className="text-[10px] uppercase tracking-widest text-[#A86B74]">
                Quick View
              </span>
              <h4 className="mt-2 line-clamp-2 text-sm font-medium">
                {product.title}
              </h4>
              <p className="mt-2 text-xs text-[#d1c7bd]">
                {formatPrice(product.price, currency)}
              </p>
            </div>

            <Link
              href={target}
              className="block w-full rounded bg-[#A86B74] py-2 text-center text-xs font-medium uppercase tracking-wider text-white transition hover:bg-[#91565f]"
            >
              View Product
            </Link>
          </div>
        </div>

        <WishlistButton
          productId={product.id || product._id}
          productTitle={product.title}
          className="absolute bottom-3 right-3 z-20"
        />
      </div>

      {/* Card details */}
      <div className="mt-4 space-y-1.5">
      <h3 className="line-clamp-2 text-[13px] font-medium leading-snug tracking-tight text-[#2C2523] sm:text-sm">
          <Link href={target} className="transition hover:text-[#A86B74]">
            {product.title}
          </Link>
        </h3>

        <p className="flex items-baseline gap-2">
          <span className="text-sm font-semibold tracking-tight text-[#2C2523]">
            {formatPrice(product.price, currency)}
          </span>
          {product.oldPrice ? (
            <span className="text-xs text-[#A89F94] line-through">
              {formatPrice(product.oldPrice, currency)}
            </span>
          ) : null}
        </p>

        {stockState.state !== "available" ? (
          <p
            className={`text-[11px] leading-5 ${
              stockState.canAddToCart ? "text-[#b7791f]" : "text-[#b3453b]"
            }`}
          >
            {stockState.message}
          </p>
        ) : null}

        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1.5">
            {(product.colors ?? []).map((color) => (
              <span
                key={color}
                className="h-3 w-3 rounded-full border border-black/10"
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}