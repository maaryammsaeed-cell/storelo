import mongoose from "mongoose";
import { baseOptions } from "./base";

const pendingSignupSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    name: { type: String, required: true },
    passwordHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
  },
  baseOptions
);

// 24 ghante baad MongoDB khud delete kar dega
pendingSignupSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.models.PendingSignup ||
  mongoose.model("PendingSignup", pendingSignupSchema);