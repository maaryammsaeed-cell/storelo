import { NextResponse, connection } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import { verifyToken } from "@/lib/auth";
import { createEmployee, listEmployees } from "@/lib/repo/employees";
import EmployeeRole from "@/lib/models/EmployeeRole";

const STATUSES = ["Active", "Inactive"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function getAdmin() {
  const store = await cookies();
  const token = store.get("admin_token")?.value;
  return token ? await verifyToken(token) : null;
}

// GET /api/admin/employees → all employees (newest first)
export async function GET() {
  await connection();
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const employees = await listEmployees();
    return NextResponse.json(employees);
  } catch (error) {
    console.error("Employee list error:", error);
    return NextResponse.json({ error: "Could not load employees." }, { status: 500 });
  }
}

// POST /api/admin/employees → add a new employee
export async function POST(request) {
  await connection();
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const firstName = String(body?.firstName || "").trim();
  const lastName = String(body?.lastName || "").trim();
  const email = String(body?.email || "").trim().toLowerCase();
  const roleId = String(body?.roleId || "").trim();
  const status = STATUSES.includes(body?.status) ? body.status : "Active";

  if (!firstName) {
    return NextResponse.json({ error: "First name is required." }, { status: 400 });
  }
  if (!EMAIL_PATTERN.test(email)) {
    return NextResponse.json(
      { error: "A valid email address is required." },
      { status: 400 }
    );
  }
  if (!mongoose.isValidObjectId(roleId)) {
    return NextResponse.json(
      { error: "Please select a valid employee role." },
      { status: 400 }
    );
  }

  try {
    const roleExists = await EmployeeRole.exists({ _id: roleId });
    if (!roleExists) {
      return NextResponse.json(
        { error: "Selected role no longer exists." },
        { status: 400 }
      );
    }

    const created = await createEmployee({
      firstName,
      lastName,
      email,
      phone: String(body?.phone || "").trim(),
      roleId,
      status,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { error: "An employee with this email already exists." },
        { status: 409 }
      );
    }
    if (error?.name === "ValidationError") {
      return NextResponse.json(
        { error: error.message || "Invalid employee details." },
        { status: 400 }
      );
    }
    console.error("Employee create error:", error);
    return NextResponse.json(
      { error: "Could not save the employee. Please try again." },
      { status: 500 }
    );
  }
}
