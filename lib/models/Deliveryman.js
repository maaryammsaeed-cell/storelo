import mongoose from "mongoose";
import { baseOptions } from "./base";

const deliverymanSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, default: "", trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, default: "", trim: true },

    identityType: {
      type: String,
      enum: ["Passport", "CNIC", "Driving License"],
      default: "Passport",
    },
    identityNumber: { type: String, default: "", trim: true },
    identityImage: { type: String, default: "" },
    deliverymanImage: { type: String, default: "" },

    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active",
    },
  },
  baseOptions
);

deliverymanSchema.index({ status: 1, createdAt: -1 });

export default mongoose.models.Deliveryman ||
  mongoose.model("Deliveryman", deliverymanSchema);
