import mongoose from "mongoose";
import { baseOptions } from "./base";

export const ROLE_PERMISSIONS = [
  "products", "orders", "customers", "employees",
  "inventory", "settings", "notifications", "pos",
  "campaigns", "reviews", "myShop", "chat",
];

const employeeRoleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    permissions: {
      type: Map,
      of: Boolean,
      default: () => Object.fromEntries(ROLE_PERMISSIONS.map((p) => [p, false])),
    },
  },
  baseOptions
);

export default mongoose.models.EmployeeRole ||
  mongoose.model("EmployeeRole", employeeRoleSchema);
