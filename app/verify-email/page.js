// app/verify-email/page.js
import { Suspense } from "react";
import AuthCard from "@/components/auth/AuthCard";
import VerifyEmailForm from "@/components/auth/VerifyEmailForm";

export const metadata = { title: "Verify your email — Storelo" };

export default function VerifyEmailPage() {
  return (
    <AuthCard
      title="Check your email"
      subtitle="Enter the 6-digit code we sent you. It expires in 5 minutes."
    >
      <Suspense fallback={<p className="text-sm text-[#6b675e]">Loading…</p>}>
        <VerifyEmailForm />
      </Suspense>
    </AuthCard>
  );
}