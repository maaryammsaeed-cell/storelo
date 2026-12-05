// components/auth/SigninForm.jsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthInput, PasswordField } from "./AuthFields";

export default function SigninForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [needsVerify, setNeedsVerify] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNeedsVerify(false);
    setLoading(true);

    try {
      const response = await fetch("/api/auth/customer/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, next }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (data.error === "EMAIL_NOT_VERIFIED") {
          setNeedsVerify(true);
          setError(data.message || "Please verify your email first.");
          return;
        }
        setError(data.message || "Email or password is incorrect.");
        return;
      }

      router.replace(data.redirectTo || "/account/orders");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function goToVerify() {
    const query = new URLSearchParams({ email: email.trim().toLowerCase() });
    if (next) query.set("next", next);
    router.push(`/verify-email?${query.toString()}`);
  }

  const forgotHref = next
    ? `/forgot-password?next=${encodeURIComponent(next)}`
    : "/forgot-password";

  return (
    <form onSubmit={handleSubmit} className="space-y-5" autoComplete="off">
      <AuthInput
        id="email"
        label="Email"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        autoComplete="off"
        disabled={loading}
        placeholder="you@example.com"
      />

      <div>
        <PasswordField
          id="password"
          label="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          disabled={loading}
          placeholder="Your password"
        />
        <div className="mt-2 text-right">
          <Link href={forgotHref} className="text-xs text-[#ae7189] hover:underline">
            Forgot password?
          </Link>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">
          <p>{error}</p>
          {needsVerify ? (
            <button type="button" onClick={goToVerify} className="mt-1 font-medium underline">
              Verify my email
            </button>
          ) : null}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-[#ae7189] px-6 py-3.5 text-sm font-medium text-white transition hover:bg-[#9a5f77] disabled:opacity-60"
      >
        {loading ? "Signing in…" : "Sign in"}
      </button>

      <p className="pt-2 text-center text-sm text-[#6b675e]">
        New here?{" "}
        <Link
          href={next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"}
          className="font-medium text-[#ae7189] hover:underline"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}

   