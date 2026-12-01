"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Package, User, MapPin, Heart, ShieldCheck } from "lucide-react";
import SignOutButton from "./SignOutButton";

const LINKS = [
  { href: "/account/orders", label: "My Orders", Icon: Package },
  { href: "/account/profile", label: "Personal Information", Icon: User },
  { href: "/account/addresses", label: "Addresses", Icon: MapPin },
  { href: "/account/wishlist", label: "Wishlist", Icon: Heart },
];

export default function AccountSidebar({ customer }) {
  const pathname = usePathname();
  const name =
    [customer?.name?.firstname, customer?.name?.lastname]
      .filter(Boolean)
      .join(" ") || "Customer";
  const email = customer?.email || "";
  const initials = name
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "CU";

  return (
    <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-[calc(100vh-3.5rem)] lg:w-[260px] lg:shrink-0 lg:flex-col lg:overflow-y-auto lg:border-r lg:border-[#ebe8e1] lg:bg-white/80 lg:backdrop-blur-xs">
      {/* Customer summary */}
      <div className="px-5 pb-4 pt-6">
        <div className="flex items-center gap-3">
          <div className="relative">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-[#fbeaf0] to-[#f2d7e0] text-xs font-bold text-[#b6677e] shadow-xs">
              {initials}
            </span>
            {customer?.emailVerified ? (
              <span
                title="Verified account"
                className="absolute -bottom-0.5 -right-0.5 grid h-3.5 w-3.5 place-items-center rounded-full bg-emerald-500 text-white ring-2 ring-white"
              >
                <ShieldCheck className="h-2.5 w-2.5" />
              </span>
            ) : null}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#1f2119]">{name}</p>
            {email ? (
              <p className="truncate text-[10px] text-[#99958a]">{email}</p>
            ) : null}
          </div>
        </div>
      </div>

      {/* Navigation links */}
      <nav className="space-y-0.5 border-t border-[#f0ede6] px-3 py-3">
        {LINKS.map(function (link) {
          const isActive = pathname.startsWith(link.href);
          const Icon = link.Icon;

          return (
            <Link
              key={link.href}
              href={link.href}
              className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs transition ${
                isActive
                  ? "bg-[#fbeaf0] font-medium text-[#b6677e] shadow-2xs"
                  : "text-[#6b6961] hover:bg-[#faf7f2] hover:text-[#1f2119]"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 transition ${
                  isActive
                    ? "text-[#b6677e]"
                    : "text-[#99958a] group-hover:text-[#1f2119]"
                }`}
                strokeWidth={1.75}
              />
              <span className="truncate">{link.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Sign Out at bottom */}
      <div className="mt-auto border-t border-[#efece4] px-3 py-3 pb-[80px]">
        <SignOutButton variant="sidebar" />
      </div>
    </aside>
  );
}
