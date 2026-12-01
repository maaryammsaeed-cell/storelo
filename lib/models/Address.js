import mongoose from "mongoose";
import { baseOptions } from "./base";

const addressSchema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true, index: true },
    label: { type: String, default: "Home", trim: true },      // Home / Office
    fullName: { type: String, default: "", trim: true },
    phone: { type: String, default: "", trim: true },
    street: { type: String, required: true, trim: true },
    line2: { type: String, default: "", trim: true },          // flat / area
    city: { type: String, required: true, trim: true },
    state: { type: String, default: "", trim: true },
    postalCode: { type: String, default: "", trim: true },
    country: { type: String, default: "Pakistan", trim: true },
    isDefault: { type: Boolean, default: false },
  },
  baseOptions
);

addressSchema.index({ customerId: 1, isDefault: -1, createdAt: -1 });

export default mongoose.models.Address || mongoose.model("Address", addressSchema);