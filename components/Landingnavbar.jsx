import Link from "next/link";
import Image from "next/image";
import { Search, User } from "lucide-react";
import CategoryMenu from "@/components/CategoryMenu";

import CartLink from "@/components/CartLink";
import { WishlistNavLink } from "@/components/WishlistButton";
export default function Landingnavbar({ storeName = "Storelo", logo = "" }) {
  return (
   <header className="sticky top-0 z-50 bg-white/10 backdrop-blur-xl border-b border-white/20">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-x-8 px-5 py-3 sm:px-8">
        <div className="flex items-center gap-2">
 <CategoryMenu />
        {/* Logo — left side */}
        <Link href="/" aria-label={storeName} className="flex items-center gap-3">
          {logo ? (
            <Image
              src={logo}
              alt={storeName}
              width={36}
              height={36}
              className="h-9 w-9 rounded-full object-cover"
            />
          ) : null}
          <span className="font-playfair text-3xl uppercase tracking-[0.3em] text-[#0f0f0f] sm:text-4xl">
            {storeName.slice(0, -1)}
            <span className="text-[#7c6759]">{storeName.slice(-1)}</span>
          </span>
        </Link>
        </div>
{/* Search + Cart — right side */}
<div className="flex items-center gap-1">
  <Link
    href="/search"
    aria-label="Search products"
    className="grid h-10 w-10 place-items-center rounded-full text-[#0f0f0f] transition hover:bg-white/60"
  >
    <Search className="h-5 w-5" />
  </Link>
 <Link
    href="/account"
    aria-label="My account & orders"
    className="grid h-10 w-10 place-items-center rounded-full text-[#0f0f0f] transition hover:bg-white/60"
  >
    <User className="h-5 w-5" />
  </Link>
  <WishlistNavLink />
  <CartLink />
</div>

      </div>
    </header>
  );
}