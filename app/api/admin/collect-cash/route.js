import { NextResponse, connection } from "next/server";
import { cookies } from "next/headers";
import { verifyToken } from "@/lib/auth";
import { getDeliveryman } from "@/lib/repo/deliverymen";
import { getEmployee } from "@/lib/repo/employees";
import {
  createCashCollection,
  listCashCollections,
} from "@/lib/repo/cashCollections";

const COLLECT_TYPES = new Set(["Deliveryman", "Store", "Employee"]);

async function getAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_token")?.value;
  return token ? await verifyToken(token) : null;
}

export async function GET() {
  await connection();

  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const transactions = await listCashCollections();
    return NextResponse.json(transactions);
  } catch (error) {
    console.error("List cash collections error:", error?.message);
    return NextResponse.json(
      { error: "Unable to load cash collection transactions." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const admin = await getAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const collectFromType = COLLECT_TYPES.has(body?.collectFromType)
    ? body.collectFromType
    : "Deliveryman";
  const paymentMethod = String(body?.paymentMethod ?? "").trim().slice(0, 80) || "Cash";
  const reference = String(body?.reference ?? "").trim().slice(0, 120);
  const amount = Number(body?.amount);

  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { error: "Please enter a valid amount greater than 0." },
      { status: 400 }
    );
  }

  try {
    let deliverymanId = null;
    let employeeId = null;
    let storeName = "";
    let collectedFromName = "";

    if (collectFromType === "Deliveryman") {
      const dmId = String(body?.deliverymanId ?? "").trim();
      if (!dmId) {
        return NextResponse.json(
          { error: "Please select a deliveryman." },
          { status: 400 }
        );
      }

      const dm = await getDeliveryman(dmId);
      if (!dm) {
        return NextResponse.json(
          { error: "Selected deliveryman was not found." },
          { status: 404 }
        );
      }

      deliverymanId = dm.id;
      collectedFromName =
        `${dm.firstName || ""} ${dm.lastName || ""}`.trim() || dm.email;
    } else if (collectFromType === "Employee") {
      const selectedEmployeeId = String(body?.employeeId ?? "").trim();
      if (!selectedEmployeeId) {
        return NextResponse.json(
          { error: "Please select an employee." },
          { status: 400 }
        );
      }

      const employee = await getEmployee(selectedEmployeeId);
      if (!employee || employee.status !== "Active") {
        return NextResponse.json(
          { error: "Selected active employee was not found." },
          { status: 404 }
        );
      }

      employeeId = employee.id;
      collectedFromName =
        `${employee.firstName || ""} ${employee.lastName || ""}`.trim() ||
        employee.email;
    } else {
      storeName = String(body?.storeName ?? "").trim().slice(0, 120);
      if (!storeName) {
        return NextResponse.json(
          { error: "Please select a store." },
          { status: 400 }
        );
      }
      collectedFromName = storeName;
    }

    const created = await createCashCollection({
      collectFromType,
      deliverymanId,
      employeeId,
      storeName,
      collectedFromName,
      paymentMethod,
      reference,
      amount,
      receivedAt: new Date(),
      collectedBy: admin.email || "",
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("Create cash collection error:", error?.message);
    return NextResponse.json(
      { error: "Unable to record cash collection." },
      { status: 500 }
    );
  }
}
