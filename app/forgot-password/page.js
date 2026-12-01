// app/forgot-password/page.js
import { Suspense } from "react";
import AuthCard from "@/components/auth/AuthCard";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

export const metadata = { title: "Forgot Password — Storelo" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Reset your password"
      subtitle="We'll email you a 6-digit code to set a new password."
    >
      <Suspense fallback={<p className="text-sm text-[#6b675e]">Loading…</p>}>
        <ForgotPasswordForm />
      </Suspense>
    </AuthCard>
  );
}