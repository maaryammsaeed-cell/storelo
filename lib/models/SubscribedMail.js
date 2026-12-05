import mongoose from "mongoose";
import { baseOptions } from "./base";

const subscribedMailSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    source: { type: String, default: "footer", trim: true },
    status: {
      type: String,
      enum: ["Subscribed", "Unsubscribed"],
      default: "Subscribed",
    },
  },
  baseOptions
);

subscribedMailSchema.index({ createdAt: -1 });

export default mongoose.models.SubscribedMail ||
  mongoose.model("SubscribedMail", subscribedMailSchema);
