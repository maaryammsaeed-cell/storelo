// app/api/account/wishlist/route.js
import { NextResponse, connection } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/mongodb";
import Customer from "@/lib/models/Customer";
import Product from "@/lib/models/Product";
import { getCustomerSession } from "@/lib/customerAuth";

async function getAuthenticatedCustomer() {
  await connection();
  return getCustomerSession();
}

export async function GET() {
  const customer = await getAuthenticatedCustomer();
  if (!customer) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  return NextResponse.json({
    productIds: (customer.wishlist || []).map(String),
  });
}

export async function POST(request) {
  const customer = await getAuthenticatedCustomer();
  if (!customer) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const productId = String(body?.productId || "");
  if (!mongoose.isValidObjectId(productId)) {
    return NextResponse.json({ error: "INVALID_PRODUCT_ID" }, { status: 400 });
  }

  await connectDB();
  const productExists = await Product.exists({
    _id: productId,
    deletedAt: null,
  });
  if (!productExists) {
    return NextResponse.json({ error: "PRODUCT_NOT_FOUND" }, { status: 404 });
  }

  await Customer.updateOne(
    { _id: customer._id },
    { $addToSet: { wishlist: productExists._id } }
  );

  return NextResponse.json({ productId, saved: true });
}

// PATCH = toggle (save <-> remove)
export async function PATCH(request) {
  try {
    const customer = await getAuthenticatedCustomer();
    if (!customer) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
    }

    const productId = String(body?.productId || "");
    if (!mongoose.isValidObjectId(productId)) {
      return NextResponse.json(
        { error: "INVALID_PRODUCT_ID" },
        { status: 400 }
      );
    }

    await connectDB();
    const productExists = await Product.exists({
      _id: productId,
      deletedAt: null,
    });
    if (!productExists) {
      return NextResponse.json({ error: "PRODUCT_NOT_FOUND" }, { status: 404 });
    }

    const productObjectId = new mongoose.Types.ObjectId(productId);

    // Pehle remove try karo: agar product wishlist mein tha to nikal jayega
    const removed = await Customer.updateOne(
      { _id: customer._id, wishlist: productObjectId },
      { $pull: { wishlist: productObjectId } }
    );

    if (removed.modifiedCount > 0) {
      return NextResponse.json({ productId, saved: false });
    }

    // Wishlist mein nahi tha, to add karo
    const added = await Customer.updateOne(
      { _id: customer._id },
      { $addToSet: { wishlist: productObjectId } }
    );

    if (added.matchedCount === 0) {
      return NextResponse.json(
        { error: "CUSTOMER_NOT_FOUND" },
        { status: 404 }
      );
    }

    return NextResponse.json({ productId, saved: true });
  } catch (error) {
    // Asal wajah terminal mein dikhegi
    console.error("Wishlist PATCH error:", error);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}

export async function DELETE(request) {
  const customer = await getAuthenticatedCustomer();
  if (!customer) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const productId = String(body?.productId || "");
  if (!mongoose.isValidObjectId(productId)) {
    return NextResponse.json({ error: "INVALID_PRODUCT_ID" }, { status: 400 });
  }

  await connectDB();
  await Customer.updateOne(
    { _id: customer._id },
    { $pull: { wishlist: new mongoose.Types.ObjectId(productId) } }
  );

  return NextResponse.json({ productId, saved: false });
}