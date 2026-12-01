import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCustomerSession } from "@/lib/customerAuth";
import connectDB from "@/lib/mongodb";
import Address from "@/lib/models/Address";
import AddressBook from "@/components/account/AddressBook";

export const metadata = { title: "Shipping Addresses — Storelo" };
export const instant = false;

export default async function AddressesPage() {
  await connection();
  const customer = await getCustomerSession();
  if (!customer) redirect("/signin?next=/account/addresses");
await connectDB();
const rows = await Address.find({ customerId: customer._id })
  .sort({ isDefault: -1, createdAt: -1 })
  .lean();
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
        <span className="text-[#1f2119]">Addresses</span>
      </nav>

      {/* Page Header */}
      <div className="mb-6">
        <h1 className="font-playfair text-3xl text-[#1f2119] sm:text-4xl">
          Delivery Addresses
        </h1>
        <p className="mt-1 text-sm text-[#8b8679]">
          Manage your shipping address to make checkout faster and effortless.
        </p>
      </div>

     <AddressBook initialAddresses={JSON.parse(JSON.stringify(rows))} />
    </div>
  );
}
