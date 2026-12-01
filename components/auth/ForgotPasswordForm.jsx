// components/auth/ForgotPasswordForm.jsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthInput, OtpInput, PasswordField } from "./AuthFields";

export default function ForgotPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "";

  const [step, setStep] = useState("email"); // "email" | "reset"
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds((value) => (value > 0 ? value - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  async function sendCode(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/customer/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.message || "Please enter a valid email.");
        return;
      }

      setStep("reset");
      setSeconds(60);
      setNotice("If this email is registered, a reset code has been sent.");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function resetPassword(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/customer/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, password, confirmPassword, next }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.message || "Could not reset your password.");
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

  async function resend() {
    setError("");
    setNotice("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/customer/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose: "reset" }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setSeconds(data.retryAfter || 60);
        setError(data.message || "Please wait before requesting another code.");
        return;
      }

      setSeconds(60);
      setNotice("If this email is registered, a new code has been sent.");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  /* ── Step 1: email ─────────────────────── */
  if (step === "email") {
    return (
      <form onSubmit={sendCode} className="space-y-5">
        <AuthInput
          id="email"
          label="Email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          disabled={loading}
          placeholder="you@example.com"
        />

        {error ? (
          <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-[#ae7189] px-6 py-3.5 text-sm font-medium text-white transition hover:bg-[#9a5f77] disabled:opacity-60"
        >
          {loading ? "Sending code…" : "Send reset code"}
        </button>

        <p className="pt-2 text-center text-sm text-[#6b675e]">
          Remembered it?{" "}
          <Link href="/signin" className="font-medium text-[#ae7189] hover:underline">
            Back to sign in
          </Link>
        </p>
      </form>
    );
  }

  /* ── Step 2: OTP + new password ────────── */
  return (
    <form onSubmit={resetPassword} className="space-y-5">
      <p className="text-center text-sm text-[#6b675e]">
        Code sent to <span className="font-medium text-[#1f2119]">{email}</span>
      </p>

      <OtpInput value={code} onChange={setCode} disabled={loading} />

      <PasswordField
        id="password"
        label="New password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        disabled={loading}
        placeholder="At least 8 characters"
      />

      <PasswordField
        id="confirmPassword"
        label="Confirm new password"
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
        disabled={loading}
        placeholder="Repeat your password"
      />

      {error ? (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>
      ) : null}

      {notice ? (
        <p className="rounded-lg bg-green-50 px-4 py-2 text-sm text-green-700">{notice}</p>
      ) : null}

      <button
        type="submit"
        disabled={loading || code.length !== 6}
        className="w-full rounded-xl bg-[#ae7189] px-6 py-3.5 text-sm font-medium text-white transition hover:bg-[#9a5f77] disabled:opacity-60"
      >
        {loading ? "Saving…" : "Reset password"}
      </button>

      <div className="flex items-center justify-between text-sm">
        <button
          type="button"
          onClick={resend}
          disabled={loading || seconds > 0}
          className="text-[#ae7189] transition hover:underline disabled:cursor-not-allowed disabled:text-[#b9b2a6] disabled:no-underline"
        >
          {seconds > 0 ? `Resend in ${seconds}s` : "Resend code"}
        </button>

        <button
          type="button"
          onClick={() => {
            setStep("email");
            setCode("");
            setError("");
            setNotice("");
          }}
          className="text-[#6b675e] hover:text-[#1f2119]"
        >
          Change email
        </button>
      </div>
    </form>
  );
}