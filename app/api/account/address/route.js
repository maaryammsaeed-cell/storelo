import { NextResponse, connection } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/mongodb";
import Address from "@/lib/models/Address";
import { getCustomerSession } from "@/lib/customerAuth";

const FIELDS = ["label","fullName","phone","street","line2","city","state","postalCode","country"];

function pick(body) {
  const out = {};
  for (const key of FIELDS) out[key] = String(body?.[key] ?? "").trim();
  return out;
}

async function auth() {
  await connection();
  const customer = await getCustomerSession();
  return customer;
}
export async function GET() {
  const customer = await auth();
  if (!customer) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  await connectDB();
  let list = await Address.find({ customerId: customer._id })
    .sort({ isDefault: -1, createdAt: -1 })
    .lean();

  if (list.length === 0 && customer.address?.street) {
    const created = await Address.create({
      customerId: customer._id,
      label: "Home",
      fullName: [customer.name?.firstname, customer.name?.lastname].filter(Boolean).join(" "),
      phone: customer.phone || "",
      street: customer.address.street,
      line2: customer.address.number || "",
      city: customer.address.city,
      state: customer.address.state || "",
      postalCode: customer.address.zipcode || "",
      isDefault: true,
    });
    list = [created.toObject()];
  }

  return NextResponse.json({ addresses: list });
}
export async function POST(request) {
  const customer = await auth();
  if (!customer) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const data = pick(await request.json().catch(() => ({})));
  if (!data.street || !data.city)
    return NextResponse.json({ error: "VALIDATION_FAILED", message: "Street and city are required." }, { status: 400 });

  await connectDB();
  const count = await Address.countDocuments({ customerId: customer._id });

  const doc = await Address.create({
    ...data,
    customerId: customer._id,
    isDefault: count === 0,
  });

  return NextResponse.json({ ok: true, address: doc }, { status: 201 });
}

export async function PATCH(request) {
  const customer = await auth();
  if (!customer) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const id = String(body.id || "");
  if (!mongoose.isValidObjectId(id))
    return NextResponse.json({ error: "INVALID_ID" }, { status: 400 });

  const data = pick(body);
  if (!data.street || !data.city)
    return NextResponse.json({ error: "VALIDATION_FAILED", message: "Street and city are required." }, { status: 400 });

  await connectDB();

  const $set = { ...data };
  if (body.isDefault === true) {
    $set.isDefault = true;
    await Address.updateMany(
      { customerId: customer._id, _id: { $ne: id } },
      { $set: { isDefault: false } }
    );
  }

  const updated = await Address.findOneAndUpdate(
    { _id: id, customerId: customer._id },
    { $set },
    { new: true, runValidators: true }
  ).lean();

  if (!updated) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  return NextResponse.json({ ok: true, address: updated });
}

export async function DELETE(request) {
  const customer = await auth();
  if (!customer) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const id = String(body.id || new URL(request.url).searchParams.get("id") || "");
  if (!mongoose.isValidObjectId(id))
    return NextResponse.json({ error: "INVALID_ID" }, { status: 400 });

  await connectDB();
  const removed = await Address.findOneAndDelete({ _id: id, customerId: customer._id }).lean();
  if (!removed) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  if (removed.isDefault) {
    const next = await Address.findOne({ customerId: customer._id }).sort({ createdAt: -1 }).lean();
    if (next) await Address.updateOne({ _id: next._id }, { $set: { isDefault: true } });
  }

  return NextResponse.json({ ok: true });
}
