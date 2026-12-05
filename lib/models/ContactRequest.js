import mongoose from "mongoose";
import { baseOptions } from "./base";

const contactRequestSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["New", "In Progress", "Resolved"],
      default: "New",
    },
    adminNote: { type: String, default: "", trim: true },
  },
  baseOptions
);

contactRequestSchema.index({ status: 1, createdAt: -1 });

export default mongoose.models.ContactRequest ||
  mongoose.model("ContactRequest", contactRequestSchema);
