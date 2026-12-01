import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCustomerSession, publicCustomer } from "@/lib/customerAuth";
import ProfileForm from "@/components/account/ProfileForm";

export const metadata = { title: "Personal Information — Storelo" };
export const instant = false;

export default async function ProfilePage() {
  await connection();
  const customer = await getCustomerSession();
  if (!customer) redirect("/signin?next=/account/profile");

  return (
    <div className="mx-auto w-full max-w-3xl pb-16">
      {/* Breadcrumb */}
      <nav className="mb-4 flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#a39d8f]">
        <Link href="/" className="transition hover:text-[#1f2119]">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/account" className="transition hover:text-[#1f2119]">
          My Account
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-[#1f2119]">Personal Information</span>
      </nav>

      {/* Page Header */}
      <div className="mb-6">
        <h1 className="font-playfair text-3xl text-[#1f2119] sm:text-4xl">
          Personal Information
        </h1>
        <p className="mt-1 text-sm text-[#8b8679]">
          Update your account profile details and contact number.
        </p>
      </div>

      <ProfileForm customer={publicCustomer(customer)} />
    </div>
  );
}
