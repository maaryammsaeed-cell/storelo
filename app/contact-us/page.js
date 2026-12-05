import { connection } from "next/server";
import { getSettings } from "@/lib/settings";
import StorefrontPageShell from "@/components/StorefrontPageShell";
import ContactUsForm from "@/components/ContactUsForm";

export const instant = false;

export const metadata = {
  title: "Contact Us — Storelo",
  description: "Get in touch with Storelo customer support for orders, exchanges, and product inquiries.",
};

export default async function ContactUsPage() {
  await connection();
  const settings = await getSettings();

  return (
    <StorefrontPageShell>
      <ContactUsForm supportEmail={settings.supportEmail} />
    </StorefrontPageShell>
  );
}
