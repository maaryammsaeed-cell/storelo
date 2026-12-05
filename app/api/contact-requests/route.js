import { NextResponse } from "next/server";
import { createContactRequest } from "@/lib/repo/contactRequests";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request) {
  try {
    const body = await request.json();

    const name = String(body?.name ?? "").trim().slice(0, 120);
    const email = String(body?.email ?? "").trim().toLowerCase().slice(0, 180);
    const phone = String(body?.phone ?? "").trim().slice(0, 40);
    const subject = String(body?.subject ?? "").trim().slice(0, 200);
    const message = String(body?.message ?? "").trim().slice(0, 3000);

    if (!name || !email || !phone || !subject || !message) {
      return NextResponse.json(
        { error: "Please fill in all required fields." },
        { status: 400 }
      );
    }

    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const created = await createContactRequest({
      name,
      email,
      phone,
      subject,
      message,
      status: "New",
    });

    return NextResponse.json(
      {
        ok: true,
        id: created.id,
        message: "Your request has been submitted. Our team will get back to you shortly.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create contact request error:", error?.message);
    return NextResponse.json(
      { error: "Unable to submit your request. Please try again." },
      { status: 500 }
    );
  }
}
