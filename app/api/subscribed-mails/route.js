import { NextResponse } from "next/server";
import { subscribeMail } from "@/lib/repo/subscribedMails";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request) {
  try {
    const body = await request.json();
    const email = String(body?.email ?? "").trim().toLowerCase().slice(0, 180);

    if (!email || !EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const { record, alreadySubscribed } = await subscribeMail(email, "footer");

    return NextResponse.json(
      {
        ok: true,
        alreadySubscribed,
        email: record.email,
        message: alreadySubscribed
          ? "This email is already on our mailing list."
          : "Thank you for subscribing to our mailing list!",
      },
      { status: alreadySubscribed ? 200 : 201 }
    );
  } catch (error) {
    console.error("Subscribe mail error:", error?.message);
    return NextResponse.json(
      { error: "Unable to subscribe right now. Please try again." },
      { status: 500 }
    );
  }
}
