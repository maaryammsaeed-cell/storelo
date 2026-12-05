import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCustomerSession } from "@/lib/customerAuth";
import AuthCard from "@/components/auth/AuthCard";

export const metadata = { title: "Continue to Checkout — Storelo" };
export const instant = false;

export default async function CheckoutGatePage() {
  await connection();

  const customer = await getCustomerSession();
  if (customer) redirect("/checkout"); // Signed-in customers go straight to checkout

  return (
    <AuthCard
      title="Sign in to continue"
      subtitle="Create an account or sign in to complete your purchase and track your order anytime."
    >
      <div className="space-y-3">
        <Link
          href="/signup?next=/checkout"
          className="block w-full rounded-xl bg-[#ae7189] px-6 py-3.5 text-center text-sm font-medium text-white transition hover:bg-[#9a5f77]"
        >
          Create account
        </Link>

        <Link
          href="/signin?next=/checkout"
          className="block w-full rounded-xl border border-[#e7e3da] px-6 py-3.5 text-center text-sm font-medium text-[#1f2119] transition hover:bg-[#faf7f2]"
        >
          Already have an account? Sign in
        </Link>

        <Link
          href="/cart"
          className="block pt-1 text-center text-xs text-[#8b8679] hover:underline"
        >
          ← Return to cart
        </Link>
      </div>
    </AuthCard>
  );
}