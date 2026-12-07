import mongoose from "mongoose";
import { baseOptions } from "./base";

const notificationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["order", "stock", "customer", "payment", "system"],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: { type: String, default: "" },        // /admin/orders/manage?id=...
    entityId: { type: String, default: "" },    // order/product/customer id
    priority: {
      type: String,
      enum: ["low", "normal", "high"],
      default: "normal",
    },
    dedupeKey: { type: String, default: "" },   // duplicate rokne ke liye
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "Admin" }],
  },
  baseOptions
);

notificationSchema.index({ createdAt: -1 });
notificationSchema.index({ dedupeKey: 1 }, { unique: true, sparse: true });

export default mongoose.models.Notification ||
  mongoose.model("Notification", notificationSchema);