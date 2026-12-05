import connectDB from "@/lib/mongodb";
import mongoose from "mongoose";
import ContactRequest from "@/lib/models/ContactRequest";
import { toDTO, toDTOs } from "./serialize";

export async function listContactRequests() {
  await connectDB();
  const docs = await ContactRequest.find({}).sort({ createdAt: -1 }).lean();
  return toDTOs(docs);
}

export async function createContactRequest(data) {
  await connectDB();
  const doc = await ContactRequest.create(data);
  return toDTO(doc.toObject());
}

export async function updateContactRequest(id, data) {
  await connectDB();
  if (!mongoose.isValidObjectId(id)) return null;
  const doc = await ContactRequest.findOneAndUpdate(
    { _id: id },
    { $set: data },
    { returnDocument: "after", runValidators: true }
  ).lean();
  return toDTO(doc);
}

export async function deleteContactRequest(id) {
  await connectDB();
  if (!mongoose.isValidObjectId(id)) return null;
  const doc = await ContactRequest.findByIdAndDelete(id).lean();
  return toDTO(doc);
}
