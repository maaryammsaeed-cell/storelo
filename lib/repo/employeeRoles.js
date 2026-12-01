import mongoose from "mongoose";
import connectDB from "@/lib/mongodb";
import EmployeeRole, { ROLE_PERMISSIONS } from "@/lib/models/EmployeeRole";

/**
 * Normalize a Mongoose Map or plain object (.lean()) into a plain boolean map.
 */
export function normalizePermissions(perms) {
  const source =
    perms instanceof Map
      ? Object.fromEntries(perms)
      : perms && typeof perms === "object" && !Array.isArray(perms)
        ? perms
        : {};

  return Object.fromEntries(
    ROLE_PERMISSIONS.map((key) => [key, Boolean(source[key])])
  );
}

/**
 * Sanitize incoming permission payload to known boolean role permission keys.
 */
export function sanitizePermissions(raw) {
  return normalizePermissions(raw);
}

/**
 * Serialize a Mongoose EmployeeRole document or lean object for API responses.
 */
export function serializeEmployeeRole(role) {
  if (!role) return null;
  return {
    id: String(role._id),
    name: role.name,
    permissions: normalizePermissions(role.permissions),
    createdAt: role.createdAt,
  };
}

export async function listEmployeeRoles() {
  await connectDB();
  const roles = await EmployeeRole.find({}).sort({ createdAt: -1 }).lean();
  return roles.map(serializeEmployeeRole);
}

export async function createEmployeeRole({ name, permissions }) {
  await connectDB();
  const role = await EmployeeRole.create({
    name,
    permissions: sanitizePermissions(permissions),
  });
  return serializeEmployeeRole(role);
}

export async function updateEmployeeRole(id, { name, permissions }) {
  if (!mongoose.isValidObjectId(id)) return { invalidId: true };
  await connectDB();

  const updated = await EmployeeRole.findByIdAndUpdate(
    id,
    { $set: { name, permissions: sanitizePermissions(permissions) } },
    { returnDocument: "after", runValidators: true }
  ).lean();

  if (!updated) return { notFound: true };
  return { role: serializeEmployeeRole(updated) };
}

export async function deleteEmployeeRole(id) {
  if (!mongoose.isValidObjectId(id)) return { invalidId: true };
  await connectDB();
  const deleted = await EmployeeRole.findByIdAndDelete(id).lean();
  if (!deleted) return { notFound: true };
  return { ok: true };
}
