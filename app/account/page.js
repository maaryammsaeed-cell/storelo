import { redirect } from "next/navigation";

export const metadata = { title: "My Account — Storelo" };

// Overview page hata diya gaya hai — account kholne par seedha orders dikhte hain.
// Purana overview code: docs/account-overview.page.backup.js
export default function AccountPage() {
  redirect("/account/orders");
}
