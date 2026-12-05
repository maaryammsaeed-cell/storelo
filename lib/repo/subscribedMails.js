import connectDB from "@/lib/mongodb";
import mongoose from "mongoose";
import SubscribedMail from "@/lib/models/SubscribedMail";
import { toDTO, toDTOs } from "./serialize";

export async function listSubscribedMails() {
  await connectDB();
  const docs = await SubscribedMail.find({}).sort({ createdAt: -1 }).lean();
  return toDTOs(docs);
}

export async function subscribeMail(email, source = "footer") {
  await connectDB();
  const normalized = String(email || "").trim().toLowerCase();
  const existing = await SubscribedMail.findOne({ email: normalized }).lean();

  if (existing) {
    if (existing.status !== "Subscribed") {
      const updated = await SubscribedMail.findOneAndUpdate(
        { _id: existing._id },
        { $set: { status: "Subscribed", source } },
        { returnDocument: "after" }
      ).lean();
      return { record: toDTO(updated), alreadySubscribed: false };
    }
    return { record: toDTO(existing), alreadySubscribed: true };
  }

  const created = await SubscribedMail.create({
    email: normalized,
    source,
    status: "Subscribed",
  });
  return { record: toDTO(created.toObject()), alreadySubscribed: false };
}

export async function deleteSubscribedMail(id) {
  await connectDB();
  if (!mongoose.isValidObjectId(id)) return null;
  const doc = await SubscribedMail.findByIdAndDelete(id).lean();
  return toDTO(doc);
}
