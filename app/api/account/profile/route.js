import { NextResponse, connection } from "next/server";
import connectDB from "@/lib/mongodb";
import Customer from "@/lib/models/Customer";
import { getCustomerSession, publicCustomer } from "@/lib/customerAuth";

export async function GET() {
  await connection();
  try {
    const customer = await getCustomerSession();
    if (!customer) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    return NextResponse.json({ customer: publicCustomer(customer) });
  } catch (error) {
    console.error("GET PROFILE ERROR:", error);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}

export async function PATCH(request) {
  await connection();
  try {
    const customer = await getCustomerSession();
    if (!customer) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const firstname = String(body.firstname || "").trim();
    const lastname = String(body.lastname || "").trim();
    const phone = String(body.phone || "").trim();

    if (!firstname && !lastname) {
      return NextResponse.json(
        { error: "VALIDATION_FAILED", message: "Please provide your first or last name." },
        { status: 400 }
      );
    }

    await connectDB();

    const updated = await Customer.findByIdAndUpdate(
      customer._id,
      {
        $set: {
          "name.firstname": firstname,
          "name.lastname": lastname,
          phone: phone,
        },
      },
      { new: true, runValidators: true }
    ).lean();

    return NextResponse.json({
      ok: true,
      customer: publicCustomer(updated),
      message: "Profile updated successfully.",
    });
  } catch (error) {
    console.error("UPDATE PROFILE ERROR:", error);
    return NextResponse.json(
      { error: "SERVER_ERROR", message: "Failed to update profile. Please try again." },
      { status: 500 }
    );
  }
}
