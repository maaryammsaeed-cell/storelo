import connectDB from "@/lib/mongodb";
import mongoose from "mongoose";
import Deliveryman from "@/lib/models/Deliveryman";
import { toDTO, toDTOs } from "./serialize";

export async function listDeliverymen() {
  await connectDB();
  const docs = await Deliveryman.find({}).sort({ _id: -1 }).lean();
  return toDTOs(docs);
}

export async function getDeliveryman(id) {
  await connectDB();
  if (!mongoose.isValidObjectId(id)) return null;
  return toDTO(await Deliveryman.findById(id).lean());
}

export async function createDeliveryman(data) {
  await connectDB();
  return toDTO((await Deliveryman.create(data)).toObject());
}

export async function updateDeliveryman(id, data) {
  await connectDB();
  if (!mongoose.isValidObjectId(id)) return null;
  return toDTO(
    await Deliveryman.findOneAndUpdate(
      { _id: id },
      { $set: data },
      { returnDocument: "after", runValidators: true }
    ).lean()
  );
}

export async function deleteDeliveryman(id) {
  await connectDB();
  if (!mongoose.isValidObjectId(id)) return null;
  return toDTO(await Deliveryman.findByIdAndDelete(id).lean());
}
