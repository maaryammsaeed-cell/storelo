import { NextResponse, connection } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import connectDB from "@/lib/mongodb";
import Order from "@/lib/models/Order";
import Product from "@/lib/models/Product";
import ContactRequest from "@/lib/models/ContactRequest";
import Customer from "@/lib/models/Customer";
import { getSettings } from "@/lib/settings";
import SubscribedMail from "@/lib/models/SubscribedMail";

export async function GET(request) {
  await connection();

  const cookieStore = await cookies();
  const token = cookieStore.get("admin_token")?.value;
  const admin = token ? await verifyToken(token) : null;

  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  const settings = await getSettings();
  const lowStockLimit = Number(settings?.lowStockLimit ?? 10);

  // Pichle 7 din ke naye signups
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  // Sirf us waqt ke baad aaye naye subscribers gino (badge ke liye).
  // `since` na ho to total count wapas karo.
  const sinceParam = request.nextUrl.searchParams.get("since");
  const sinceDate = sinceParam ? new Date(sinceParam) : null;
  const validSince =
    sinceDate && !Number.isNaN(sinceDate.getTime()) ? sinceDate : null;

  const subscriberFilter = validSince
    ? { status: "Subscribed", createdAt: { $gt: validSince } }
    : { status: "Subscribed" };

  const [orders, requests, lowStock, subscribedMails, customers] =
    await Promise.all([
      Order.countDocuments({ status: "Pending Payment" }),
      ContactRequest.countDocuments({ status: "New" }),
      Product.countDocuments({
        deletedAt: null,
        stock: { $ne: null, $lte: lowStockLimit },
      }),
      SubscribedMail.countDocuments(subscriberFilter),
      Customer.countDocuments({ createdAt: { $gte: weekAgo } }),
    ]);

  return NextResponse.json({
    orders,
    requests,
    lowStock,
    subscribedMails,
    customers,
    // Settings toggles → sidebar badges visibility
    showNotifications: settings?.emailNotifications !== false,
    showOrders: settings?.orderNotifications !== false,
  });
}