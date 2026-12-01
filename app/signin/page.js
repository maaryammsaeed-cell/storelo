// app/signin/page.js
import { Suspense } from "react";
import AuthCard from "@/components/auth/AuthCard";
import SigninForm from "@/components/auth/SigninForm";

export const metadata = { title: "Sign In — Storelo" };

export default function SigninPage() {
  return (
    <AuthCard title="Welcome back" subtitle="Sign in to continue shopping.">
      <Suspense fallback={<p className="text-sm text-[#6b675e]">Loading…</p>}>
        <SigninForm />
      </Suspense>
    </AuthCard>
  );
}