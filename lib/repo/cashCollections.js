import connectDB from "@/lib/mongodb";
import mongoose from "mongoose";
import CashCollection from "@/lib/models/CashCollection";
import { toDTO, toDTOs } from "./serialize";

export async function listCashCollections() {
  await connectDB();
  const docs = await CashCollection.find({})
    .sort({ receivedAt: -1, createdAt: -1 })
    .lean();
  return toDTOs(docs);
}

export async function createCashCollection(data) {
  await connectDB();
  const doc = await CashCollection.create(data);
  return toDTO(doc.toObject());
}

export async function deleteCashCollection(id) {
  await connectDB();
  if (!mongoose.isValidObjectId(id)) return null;
  const doc = await CashCollection.findByIdAndDelete(id).lean();
  return toDTO(doc);
}
