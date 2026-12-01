import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Heart, ShoppingBag, ArrowRight } from "lucide-react";
import { getCustomerSession } from "@/lib/customerAuth";

export const metadata = { title: "My Wishlist — Storelo" };
export const instant = false;

export default async function WishlistPage() {
  await connection();
  const customer = await getCustomerSession();
  if (!customer) redirect("/signin?next=/account/wishlist");

  return (
    <div className="mx-auto w-full max-w-3xl pb-16">
      {/* Breadcrumb */}
      <nav className="mb-4 flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#a39d8f]">
        <Link href="/" className="transition hover:text-[#1f2119]">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/account" className="transition hover:text-[#1f2119]">
          My Account
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-[#1f2119]">Wishlist</span>
      </nav>

      {/* Page Header */}
      <div className="mb-6">
        <h1 className="font-playfair text-3xl text-[#1f2119] sm:text-4xl">
          My Wishlist
        </h1>
        <p className="mt-1 text-sm text-[#8b8679]">
          Saved products you love and want to pick up later.
        </p>
      </div>

      {/* Clean Wishlist State */}
      <div className="rounded-2xl border border-[#e8e4dc] bg-white p-10 text-center shadow-2xs sm:p-14">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#fbeaf0] text-[#b6677e]">
          <Heart className="h-8 w-8" strokeWidth={1.6} />
        </div>
        <h3 className="mt-4 font-playfair text-xl text-[#1f2119]">
          Your Wishlist is currently empty
        </h3>
        <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#77756d]">
          As you browse our latest collections, tap the heart icon on any item
          you love to save it here for effortless shopping anytime.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href="/#products"
            className="inline-flex items-center gap-2 rounded-xl bg-[#1f2119] px-6 py-2.5 text-xs font-medium text-white shadow-xs transition hover:bg-[#343729]"
          >
            <ShoppingBag className="h-4 w-4" />
            Explore Store Catalog
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
