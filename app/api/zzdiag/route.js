import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const uri = process.env.MONGODB_URI || "";
  const masked = uri.replace(/:\/\/([^:]+):([^@]+)@/, "://$1:***@");
  const out = { hasUri: Boolean(uri), uri: masked, node: process.version };

  try {
    const mongoose = (await import("mongoose")).default;
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    const ping = await mongoose.connection.db.admin().command({ ping: 1 });
    out.ping = ping.ok;
    out.db = mongoose.connection.name;
    await mongoose.disconnect();
  } catch (e) {
    out.errorName = e?.name;
    out.errorMessage = String(e?.message || e);
  }

  return NextResponse.json(out);
}
