 import mongoose from "mongoose";
    import connectDB from "@/lib/mongodb";
    import Employee from "@/lib/models/Employee";
    import "@/lib/models/EmployeeRole"; // populate("roleId") ke liye register zaroori hai
    
    function serializeEmployee(doc) {
      if (!doc) return null;
      const roleObj =
        doc.roleId && typeof doc.roleId === "object" && doc.roleId.name
          ? { id: String(doc.roleId._id), name: doc.roleId.name }
          : null;
    
      return {
        id: String(doc._id),
        firstName: doc.firstName,
        lastName: doc.lastName || "",
        email: doc.email,
        phone: doc.phone || "",
        roleId: roleObj ? roleObj.id : String(doc.roleId || ""),
        roleName: roleObj ? roleObj.name : "Unknown Role",
        status: doc.status || "Active",
        createdAt: doc.createdAt,
      };
    }
    
    export async function listEmployees() {
      await connectDB();
      const docs = await Employee.find({})
        .populate("roleId", "name")
        .sort({ createdAt: -1 })
        .lean();
      return docs.map(serializeEmployee);
    }

    export async function getEmployee(id) {
      await connectDB();
      if (!mongoose.isValidObjectId(id)) return null;
      return serializeEmployee(await Employee.findById(id).lean());
    }
    
    export async function createEmployee(data) {
      await connectDB();
      const created = await Employee.create(data);
      const populated = await Employee.findById(created._id)
        .populate("roleId", "name")
        .lean();
      return serializeEmployee(populated);
    }
    
    export async function deleteEmployee(id) {
      if (!mongoose.isValidObjectId(id)) return null;
      await connectDB();
      return await Employee.findByIdAndDelete(id).lean();
    }