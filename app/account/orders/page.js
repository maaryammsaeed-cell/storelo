import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCustomerSession } from "@/lib/customerAuth";
import { getSettings } from "@/lib/settings";
import { formatPrice } from "@/lib/format";
import connectDB from "@/lib/mongodb";
import Order from "@/lib/models/Order";
import { listProductsByIds } from "@/lib/repo/products";
import OrdersList from "@/components/account/OrdersList";

export const instant = false;
export const metadata = { title: "My Orders — Storelo" };

export default async function OrdersPage() {
  await connection();
  const customer = await getCustomerSession();
  if (!customer) redirect("/signin?next=/account/orders");

  await connectDB();
  const settings = await getSettings();

  const orders = await Order.find({ customerId: customer._id })
    .sort({ date: -1 })
    .lean();

  const products = await listProductsByIds(
    orders.flatMap((o) => o.items.map((i) => i.productId))
  );
  const imageById = new Map(products.map((p) => [String(p.id), p.image]));

  const data = orders.map((o) => {
    const date = o.date ? new Date(o.date) : null;
    const validDate = date && !Number.isNaN(date.getTime()) ? date : null;

    return {
      id: String(o._id),
      orderNumber: o.orderNumber,
      dateISO: validDate ? validDate.toISOString() : "",
      dateLabel: validDate
        ? validDate.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
        : "Unknown date",
      timeLabel: validDate
        ? validDate.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
          })
        : "",
      totalLabel: formatPrice(o.totalAmount, settings.currency),
      totalAmount: o.totalAmount,
      currency: settings.currency || "Rs.",
      paymentMethod: o.paymentMethod || "Cash on Delivery",
      paymentStatus: o.paymentStatus || "Pending",
      status: o.status || "Processing",
      shippingAddress: o.customer
        ? {
            name: o.customer.name || "",
            phone: o.customer.phone || "",
            address: o.customer.address || "",
            city: o.customer.city || "",
            state: o.customer.state || "",
            postalCode: o.customer.postalCode || "",
          }
        : null,
      items: (o.items || []).map((i) => ({
        productId: String(i.productId),
        title: i.title,
        quantity: i.quantity,
        price: i.price,
        priceLabel: formatPrice(i.price, settings.currency),
        lineTotalLabel: formatPrice(
          i.lineTotal || i.price * i.quantity,
          settings.currency
        ),
        image: i.image || imageById.get(String(i.productId)) || "",
        isPreorder: Boolean(i.isPreorder),
        isBackorder: Boolean(i.isBackorder),
      })),
    };
  });

  return (
    <div className="mx-auto w-full max-w-4xl pb-16">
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
        <span className="text-[#1f2119]">Orders</span>
      </nav>

      {/* Page Header */}
      <div className="mb-6">
        <h1 className="font-playfair text-3xl text-[#1f2119] sm:text-4xl">
          My Orders
        </h1>
        <p className="mt-1 text-sm text-[#8b8679]">
          Track shipments, view detailed receipts, or reorder items in one click.
        </p>
      </div>

      {/* Orders List Component */}
      <OrdersList orders={data} />
    </div>
  );
}
