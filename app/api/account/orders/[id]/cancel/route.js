import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/mongodb";
import Order from "@/lib/models/Order";
import Payment from "@/lib/models/Payment";
import Product from "@/lib/models/Product";
import { getCustomerSession } from "@/lib/customerAuth";
import { releaseItem } from "@/lib/stock";

const CANCELLABLE = ["Processing", "Pending Payment"];

function fail(status, code, message) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  throw error;
}

export async function POST(request, ctx) {
  try {
    // 1) Login zaroori
    const customer = await getCustomerSession();
    if (!customer) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const { id } = await ctx.params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    await connectDB();

    // 2) Ownership — sirf apna order
    const found = await Order.findOne({
      _id: id,
      customerId: customer._id,
    })
      .select("status paymentStatus")
      .lean();

    if (!found) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    // 3) Sirf Processing / Pending Payment cancel ho sakte hain
    if (!CANCELLABLE.includes(found.status)) {
      return NextResponse.json(
        {
          error: "NOT_CANCELLABLE",
          message: "This order can no longer be cancelled.",
        },
        { status: 409 }
      );
    }

    // 4) Paid order customer khud cancel nahi kar sakta — refund support se
    if (found.paymentStatus === "Paid") {
      return NextResponse.json(
        {
          error: "REFUND_REQUIRED",
          message:
            "This order is already paid. Please contact support to request a refund.",
        },
        { status: 409 }
      );
    }

    // 5) Transaction — stock + order update
    const session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        const order = await Order.findOne({
          _id: id,
          customerId: customer._id,
        }).session(session);

        if (!order) fail(404, "NOT_FOUND", "Order not found.");
        if (!CANCELLABLE.includes(order.status)) {
          fail(409, "NOT_CANCELLABLE", "This order can no longer be cancelled.");
        }
        if (order.paymentStatus === "Paid") {
          fail(409, "REFUND_REQUIRED", "This order is already paid. Please contact support to request a refund.");
        }

        // 5) Stock wapas
        for (const item of order.items) {
          // preorder/backorder ka stock kabhi hold nahi hua — wapas bhi nahi
          if (item.isPreorder || item.isBackorder) continue;

          if (order.stockState === "held") {
            // online payment pending tha → hold release
            await releaseItem(item.productId, item.quantity, session);
          } else if (order.stockState === "committed") {
            // COD → stock pehle already minus ho chuka → wapas barhao
            await Product.updateOne(
              { _id: item.productId },
              { $inc: { stock: item.quantity } },
              { session }
            );
          }
        }

        // 6) Payment status update (pending se cancel)
        if (order.paymentId) {
          await Payment.updateOne(
            { _id: order.paymentId, status: "pending" },
            { $set: { status: "cancelled" } },
            { session }
          );
        }

        // 7) Order update
        order.status = "Cancelled";
        if (order.paymentStatus === "Pending") {
          order.paymentStatus = "Cancelled";
        }
        order.stockState =
          order.stockState === "held" ? "released" : "restocked";
        order.restockedAt = new Date();

        await order.save({ session });
      });
    } finally {
      await session.endSession();
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    const status = error.status || 500;

    if (status >= 500) {
      console.error("CANCEL ORDER ERROR:", error.message);
    }

    return NextResponse.json(
      {
        error: error.code || "CANCEL_FAILED",
        message:
          status < 500 ? error.message : "Order cancel nahi ho saka.",
      },
      { status }
    );
  }
}