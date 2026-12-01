// app/signup/page.js
import { Suspense } from "react";
import AuthCard from "@/components/auth/AuthCard";
import SignupForm from "@/components/auth/SignupForm";

export const metadata = { title: "Create Account — Storelo" };

export default function SignupPage() {
  return (
    <AuthCard
      title="Create your account"
      subtitle="Shop faster, track orders and save your details."
    >
      <Suspense fallback={<p className="text-sm text-[#6b675e]">Loading…</p>}>
        <SignupForm />
      </Suspense>
    </AuthCard>
  );
}