import mongoose from "mongoose";
import { baseOptions } from "./base";

const cashCollectionSchema = new mongoose.Schema(
  {
    collectFromType: {
      type: String,
      enum: ["Deliveryman", "Store", "Employee"],
      required: true,
      default: "Deliveryman",
    },
    deliverymanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Deliveryman",
      default: null,
    },
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      default: null,
    },
    storeName: {
      type: String,
      default: "",
      trim: true,
    },
    collectedFromName: {
      type: String,
      required: true,
      trim: true,
    },
    paymentMethod: {
      type: String,
      default: "Cash",
      trim: true,
    },
    reference: {
      type: String,
      default: "",
      trim: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    receivedAt: {
      type: Date,
      default: Date.now,
    },
    collectedBy: {
      type: String,
      default: "",
      trim: true,
    },
  },
  baseOptions
);

cashCollectionSchema.index({ receivedAt: -1 });
cashCollectionSchema.index({ collectFromType: 1, receivedAt: -1 });

export default mongoose.models.CashCollection ||
  mongoose.model("CashCollection", cashCollectionSchema);
