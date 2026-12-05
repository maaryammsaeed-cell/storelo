 import mongoose from "mongoose";
    import { baseOptions } from "./base";
    
    const employeeSchema = new mongoose.Schema(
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
        roleId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "EmployeeRole",
          required: true,
        },
        status: {
          type: String,
          enum: ["Active", "Inactive"],
          default: "Active",
        },
      },
      baseOptions
    );
    
    employeeSchema.index({ status: 1, createdAt: -1 });
    
    export default mongoose.models.Employee ||
      mongoose.model("Employee", employeeSchema);