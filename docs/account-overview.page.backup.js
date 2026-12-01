import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  Package,
  User,
  MapPin,
  Heart,
  ChevronRight,
  Headphones,
  Pencil,
  Truck,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck,
  Calendar,
  ShoppingBag,
  Phone,
  Home,
} from "lucide-react";
import { getCustomerSession } from "@/lib/customerAuth";
import { getSettings } from "@/lib/settings";
import { formatPrice } from "@/lib/format";
import connectDB from "@/lib/mongodb";
import Order from "@/lib/models/Order";
import { listProductsByIds } from "@/lib/repo/products";
import SignOutButton from "@/components/account/SignOutButton";

export const metadata = { title: "My Account — Storelo" };
export const instant = false;

function fullName(customer) {
  return (
    [customer?.name?.firstname, customer?.name?.lastname]
      .filter(Boolean)
      .join(" ") || "Customer"
  );
}

function initials(name) {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "CU"
  );
}

const STATUS_THEMES = {
  Processing: {
    badge: "bg-amber-50 text-amber-800 border-amber-200/80",
    dot: "bg-amber-500 animate-pulse",
    icon: Clock,
  },
  Shipped: {
    badge: "bg-blue-50 text-blue-700 border-blue-200/80",
    dot: "bg-blue-500",
    icon: Truck,
  },
  Delivered: {
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    dot: "bg-emerald-500",
    icon: CheckCircle2,
  },
  Cancelled: {
    badge: "bg-rose-50 text-rose-700 border-rose-200/80",
    dot: "bg-rose-500",
    icon: Clock,
  },
  "Pending Payment": {
    badge: "bg-sky-50 text-sky-800 border-sky-200/80",
    dot: "bg-sky-500",
    icon: Clock,
  },
};

export default async function AccountPage() {
  await connection();
  const customer = await getCustomerSession();
  if (!customer) redirect("/signin?next=/account");

  await connectDB();
  const settings = await getSettings();

  // Fetch orders for this customer
  const orders = await Order.find({ customerId: customer._id })
    .sort({ date: -1 })
    .lean();

  const totalOrders = orders.length;
  const activeOrders = orders.filter((o) =>
    ["Processing", "Shipped", "Pending Payment"].includes(o.status)
  ).length;
  const deliveredOrders = orders.filter((o) => o.status === "Delivered").length;

  // Latest order
  const latestOrder = orders[0] || null;
  let latestOrderProducts = [];
  if (latestOrder && latestOrder.items?.length) {
    const productIds = latestOrder.items.map((i) => i.productId);
    const fetchedProducts = await listProductsByIds(productIds);
    const imgMap = new Map(
      fetchedProducts.map((p) => [String(p.id), p.image])
    );
    latestOrderProducts = latestOrder.items.map((item) => ({
      ...item,
      image: item.image || imgMap.get(String(item.productId)) || "",
    }));
  }

  const name = fullName(customer);
  const userInitials = initials(name);
  const email = customer.email || "";
  const phone = customer.phone || "";
  const address = customer.address || {};
  const hasAddress = Boolean(address.city || address.street);

  const memberSince = customer.joinedDate || customer.createdAt
    ? new Date(customer.joinedDate || customer.createdAt).toLocaleDateString(
        "en-US",
        { month: "short", year: "numeric" }
      )
    : "Recently";

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 pb-20">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#a39d8f]">
        <Link href="/" className="transition hover:text-[#1f2119]">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-[#1f2119]">My Account</span>
      </nav>

      {/* Hero Welcome Card */}
      <div className="relative overflow-hidden rounded-3xl border border-[#e8e4dc] bg-gradient-to-br from-white via-[#fcfbf9] to-[#f9f5f0] p-6 shadow-xs sm:p-8">
        <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 sm:gap-5">
            {/* Avatar */}
            <div className="relative">
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-[#fde5ed] to-[#f7cad7] text-lg font-bold text-[#b6677e] shadow-sm sm:h-20 sm:w-20 sm:text-xl">
                {userInitials}
              </span>
              {customer.emailVerified ? (
                <span
                  title="Verified Account"
                  className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-emerald-500 text-white ring-2 ring-white"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                </span>
              ) : null}
            </div>

            {/* User Info */}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate font-playfair text-2xl font-bold text-[#1f2119] sm:text-3xl">
                  {name}
                </h1>
                {customer.emailVerified && (
                  <span className="hidden items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200/70 sm:inline-flex">
                    <ShieldCheck className="h-3 w-3 text-emerald-600" />
                    Verified
                  </span>
                )}
              </div>

              <p className="mt-0.5 truncate text-xs text-[#77756d] sm:text-sm">
                {email}
              </p>

              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-[#8b8679]">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#f4eee6] px-2.5 py-0.5 font-medium text-[#7d6856]">
                  <Calendar className="h-3 w-3" /> Member since {memberSince}
                </span>

                {phone ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 font-medium text-[#77756d] border border-[#e8e4dc]">
                    <Phone className="h-3 w-3" /> {phone}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2.5 sm:flex-col sm:items-end">
            <Link
              href="/account/profile"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#dcd7cb] bg-white px-4 py-2 text-xs font-medium text-[#1f2119] shadow-2xs transition hover:bg-[#faf7f2] hover:border-[#1f2119]"
            >
              <Pencil className="h-3.5 w-3.5 text-[#b6677e]" />
              Edit Profile
            </Link>
            <Link
              href="/account/orders"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1f2119] px-4 py-2 text-xs font-medium text-white shadow-2xs transition hover:bg-[#383b2d]"
            >
              <Package className="h-3.5 w-3.5" />
              View Orders
            </Link>
          </div>
        </div>

        {/* Ambient background decoration */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#fcecee]/50 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 right-1/3 h-40 w-40 rounded-full bg-[#faf2e6]/70 blur-2xl"
        />
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {/* Total Orders */}
        <Link
          href="/account/orders"
          className="group rounded-2xl border border-[#e8e4dc] bg-white p-4 shadow-2xs transition hover:border-[#b6677e]/40 hover:shadow-xs sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#fbeaf0] text-[#b6677e] transition group-hover:scale-105">
              <Package className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-[#b9b2a6] transition group-hover:translate-x-0.5" />
          </div>
          <div className="mt-3">
            <span className="block text-xl font-bold text-[#1f2119] sm:text-2xl">
              {totalOrders}
            </span>
            <span className="text-[11px] font-medium text-[#8b8679]">
              Total Orders
            </span>
          </div>
        </Link>

        {/* Active Deliveries */}
        <Link
          href="/account/orders"
          className="group rounded-2xl border border-[#e8e4dc] bg-white p-4 shadow-2xs transition hover:border-blue-400/40 hover:shadow-xs sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:scale-105">
              <Truck className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-[#b9b2a6] transition group-hover:translate-x-0.5" />
          </div>
          <div className="mt-3">
            <span className="block text-xl font-bold text-[#1f2119] sm:text-2xl">
              {activeOrders}
            </span>
            <span className="text-[11px] font-medium text-[#8b8679]">
              {activeOrders > 0 ? "In Delivery" : "Active Orders"}
            </span>
          </div>
        </Link>

        {/* Delivered Orders */}
        <Link
          href="/account/orders"
          className="group rounded-2xl border border-[#e8e4dc] bg-white p-4 shadow-2xs transition hover:border-emerald-400/40 hover:shadow-xs sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-600 transition group-hover:scale-105">
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-[#b9b2a6] transition group-hover:translate-x-0.5" />
          </div>
          <div className="mt-3">
            <span className="block text-xl font-bold text-[#1f2119] sm:text-2xl">
              {deliveredOrders}
            </span>
            <span className="text-[11px] font-medium text-[#8b8679]">
              Delivered
            </span>
          </div>
        </Link>

        {/* Saved Addresses */}
        <Link
          href="/account/addresses"
          className="group rounded-2xl border border-[#e8e4dc] bg-white p-4 shadow-2xs transition hover:border-[#b6677e]/40 hover:shadow-xs sm:p-5"
        >
          <div className="flex items-center justify-between">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-50 text-amber-700 transition group-hover:scale-105">
              <MapPin className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-[#b9b2a6] transition group-hover:translate-x-0.5" />
          </div>
          <div className="mt-3">
            <span className="block text-xl font-bold text-[#1f2119] sm:text-2xl">
              {hasAddress ? "1" : "0"}
            </span>
            <span className="truncate text-[11px] font-medium text-[#8b8679]">
              {hasAddress ? address.city || "Saved" : "Add Address"}
            </span>
          </div>
        </Link>
      </div>

      {/* Recent / Active Order Spotlight */}
      <section className="rounded-2xl border border-[#e8e4dc] bg-white p-6 shadow-2xs sm:p-7">
        <div className="flex items-center justify-between border-b border-[#efece4] pb-4">
          <div>
            <h2 className="text-base font-semibold text-[#1f2119] sm:text-lg">
              Recent Activity
            </h2>
            <p className="text-xs text-[#8b8679]">
              Keep track of your latest purchase and delivery status.
            </p>
          </div>
          {totalOrders > 0 && (
            <Link
              href="/account/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#b6677e] hover:underline"
            >
              View all ({totalOrders})
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        <div className="mt-5">
          {latestOrder ? (
            <div className="rounded-2xl border border-[#e8e4dc] bg-[#faf8f5] p-4.5 transition sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-sm font-bold text-[#1f2119]">
                    #{latestOrder.orderNumber || String(latestOrder._id).slice(-6).toUpperCase()}
                  </span>
                  <span className="text-xs text-[#8b8679]">
                    •{" "}
                    {latestOrder.date
                      ? new Date(latestOrder.date).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "Recently placed"}
                  </span>
                </div>

                {/* Status Badge */}
                {(() => {
                  const cfg = STATUS_THEMES[latestOrder.status] || {
                    badge: "bg-stone-50 text-stone-700 border-stone-200",
                    dot: "bg-stone-500",
                  };
                  return (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${cfg.badge}`}
                    >
                      <span className={`h-2 w-2 rounded-full ${cfg.dot}`} />
                      {latestOrder.status || "Processing"}
                    </span>
                  );
                })()}
              </div>

              {/* Items row */}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {latestOrderProducts.slice(0, 3).map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2.5 rounded-xl border border-[#e8e4dc] bg-white p-2"
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.title || "Product"}
                        className="h-10 w-10 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="grid h-10 w-10 place-items-center rounded-lg bg-[#f4eee6] text-[#8b8679]">
                        <Package className="h-5 w-5" />
                      </div>
                    )}
                    <div className="max-w-[130px] sm:max-w-[180px]">
                      <p className="truncate text-xs font-medium text-[#1f2119]">
                        {item.title}
                      </p>
                      <p className="text-[10px] text-[#8b8679]">
                        Qty: {item.quantity}
                      </p>
                    </div>
                  </div>
                ))}

                {latestOrderProducts.length > 3 && (
                  <div className="grid h-14 w-14 place-items-center rounded-xl border border-[#e8e4dc] bg-white text-xs font-medium text-[#77756d]">
                    +{latestOrderProducts.length - 3} more
                  </div>
                )}
              </div>

              {/* Card Footer */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#ede9e1] pt-3 text-xs">
                <div>
                  <span className="text-[#8b8679]">Total Amount: </span>
                  <span className="font-semibold text-[#1f2119]">
                    {formatPrice(latestOrder.totalAmount, settings.currency)}
                  </span>
                </div>

                <Link
                  href="/account/orders"
                  className="inline-flex items-center gap-1 font-semibold text-[#b6677e] hover:underline"
                >
                  Track & View Receipt
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#ded9cd] bg-[#fbf9f6] p-8 text-center sm:p-10">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#fbeaf0] text-[#b6677e]">
                <ShoppingBag className="h-6 w-6" strokeWidth={1.75} />
              </div>
              <h3 className="mt-3.5 font-playfair text-lg text-[#1f2119]">
                You haven&apos;t placed any orders yet
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-[#77756d]">
                Explore our curated catalog to discover beautiful fashion,
                lifestyle, and daily essentials.
              </p>
              <div className="mt-5">
                <Link
                  href="/#products"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1f2119] px-5 py-2.5 text-xs font-medium text-white shadow-xs transition hover:bg-[#36382a]"
                >
                  Start Shopping
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Account Navigation Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Orders Card */}
        <Link
          href="/account/orders"
          className="group relative flex flex-col justify-between rounded-2xl border border-[#e8e4dc] bg-white p-5 shadow-2xs transition hover:border-[#b6677e]/50 hover:shadow-xs"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#fbeaf0] text-[#b6677e] transition group-hover:scale-105">
                <Package className="h-5 w-5" strokeWidth={1.8} />
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#b6677e] group-hover:underline">
                View Orders
                <ChevronRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[#1f2119]">
              My Orders & Receipts
            </h3>
            <p className="mt-1 text-xs text-[#77756d] leading-relaxed">
              Track live courier parcels, view invoice receipts, and reorder previous items.
            </p>
          </div>
          <div className="mt-4 border-t border-[#f2efe9] pt-3 text-[11px] text-[#8b8679]">
            {totalOrders > 0
              ? `${totalOrders} order${totalOrders > 1 ? "s" : ""} placed to date`
              : "No orders yet"}
          </div>
        </Link>

        {/* Profile Card */}
        <Link
          href="/account/profile"
          className="group relative flex flex-col justify-between rounded-2xl border border-[#e8e4dc] bg-white p-5 shadow-2xs transition hover:border-[#b6677e]/50 hover:shadow-xs"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-50 text-amber-700 transition group-hover:scale-105">
                <User className="h-5 w-5" strokeWidth={1.8} />
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#b6677e] group-hover:underline">
                Manage
                <ChevronRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[#1f2119]">
              Personal Information
            </h3>
            <p className="mt-1 text-xs text-[#77756d] leading-relaxed">
              Update your name, contact phone number, and verify your account credentials.
            </p>
          </div>
          <div className="mt-4 border-t border-[#f2efe9] pt-3 text-[11px] text-[#8b8679]">
            {email}
          </div>
        </Link>

        {/* Shipping Addresses Card */}
        <Link
          href="/account/addresses"
          className="group relative flex flex-col justify-between rounded-2xl border border-[#e8e4dc] bg-white p-5 shadow-2xs transition hover:border-[#b6677e]/50 hover:shadow-xs"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-blue-50 text-blue-700 transition group-hover:scale-105">
                <MapPin className="h-5 w-5" strokeWidth={1.8} />
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#b6677e] group-hover:underline">
                Edit Address
                <ChevronRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[#1f2119]">
              Shipping Addresses
            </h3>
            <p className="mt-1 text-xs text-[#77756d] leading-relaxed">
              Maintain your home or office address for fast, friction-free checkout.
            </p>
          </div>
          <div className="mt-4 border-t border-[#f2efe9] pt-3 text-[11px] text-[#8b8679] truncate">
            {hasAddress
              ? `${address.street ? address.street + ", " : ""}${address.city || ""}`
              : "No shipping address set yet"}
          </div>
        </Link>

        {/* Wishlist Card */}
        <Link
          href="/account/wishlist"
          className="group relative flex flex-col justify-between rounded-2xl border border-[#e8e4dc] bg-white p-5 shadow-2xs transition hover:border-[#b6677e]/50 hover:shadow-xs"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-rose-50 text-rose-600 transition group-hover:scale-105">
                <Heart className="h-5 w-5" strokeWidth={1.8} />
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#b6677e] group-hover:underline">
                View Saved
                <ChevronRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[#1f2119]">
              Wishlist & Saved Items
            </h3>
            <p className="mt-1 text-xs text-[#77756d] leading-relaxed">
              Keep track of products you love and wish to purchase on your next visit.
            </p>
          </div>
          <div className="mt-4 border-t border-[#f2efe9] pt-3 text-[11px] text-[#8b8679]">
            Saved products collection
          </div>
        </Link>
      </div>

      {/* Snapshot Row: Default Address & Need Help */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Default Delivery Address Card */}
        <div className="rounded-2xl border border-[#e8e4dc] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-[#efece4] pb-3">
            <div className="flex items-center gap-2">
              <Home className="h-4 w-4 text-[#b6677e]" />
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#1f2119]">
                Default Address
              </h4>
            </div>
            <Link
              href="/account/addresses"
              className="text-xs font-medium text-[#b6677e] hover:underline"
            >
              {hasAddress ? "Change" : "Add"}
            </Link>
          </div>

          <div className="mt-3 text-xs text-[#55524b]">
            {hasAddress ? (
              <div className="space-y-1">
                <p className="font-medium text-[#1f2119]">
                  {address.number ? `${address.number}, ` : ""}
                  {address.street}
                </p>
                <p>
                  {[address.city, address.state, address.zipcode]
                    .filter(Boolean)
                    .join(", ")}
                </p>
                {phone && (
                  <p className="text-[11px] text-[#8b8679] flex items-center gap-1 pt-1">
                    <Phone className="h-3 w-3" /> {phone}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-[#8b8679]">
                You haven&apos;t specified a default shipping address yet.
              </p>
            )}
          </div>
        </div>

        {/* Need Help Card */}
        <div className="rounded-2xl border border-[#e8e4dc] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between border-b border-[#efece4] pb-3">
            <div className="flex items-center gap-2">
              <Headphones className="h-4 w-4 text-emerald-600" />
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#1f2119]">
                Customer Support
              </h4>
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Online
            </span>
          </div>

          <div className="mt-3">
            <p className="text-xs text-[#77756d] leading-relaxed">
              Need assistance with an existing order, exchange, or delivery inquiry?
              Our team is ready to assist you.
            </p>
            <div className="mt-3">
              <Link
                href="/messages"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#e8e4dc] bg-[#faf8f5] px-3.5 py-1.5 text-xs font-medium text-[#1f2119] transition hover:bg-[#f2eee6]"
              >
                Contact Support Desk
                <ChevronRight className="h-3.5 w-3.5 text-[#b6677e]" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Logout Box */}
      <div className="overflow-hidden rounded-2xl border border-[#e8e4dc] bg-white shadow-2xs">
        <SignOutButton />
      </div>
    </div>
  );
}
