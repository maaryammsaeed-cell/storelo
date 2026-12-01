// components/auth/VerifyEmailForm.jsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { OtpInput } from "./AuthFields";

export default function VerifyEmailForm() {
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get("email") || "";
  const next = params.get("next") || "";

  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(60);

  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds((value) => (value > 0 ? value - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (code.length !== 6) {
      setError("Please enter all 6 digits.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/customer/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, next }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(
          data.error === "SIGNUP_EXPIRED"
            ? "Your signup expired. Please create the account again."
            : data.message || "Verification failed."
        );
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

  async function handleResend() {
    setError("");
    setNotice("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/customer/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose: "signup" }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (data.error === "SIGNUP_EXPIRED") {
          setError("Your signup expired. Please create the account again.");
        } else if (response.status === 429) {
          setSeconds(data.retryAfter || 60);
          setError(data.message || "Please wait before requesting another code.");
        } else {
          setError(data.message || "Could not resend the code.");
        }
        return;
      }

      setSeconds(60);
      setNotice("A new code has been sent.");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (!email) {
    return (
      <div className="space-y-4 text-center text-sm text-[#6b675e]">
        <p>No email address found. Please start again.</p>
        <Link href="/signup" className="font-medium text-[#ae7189] hover:underline">
          Create an account
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <p className="text-center text-sm text-[#6b675e]">
        Code sent to <span className="font-medium text-[#1f2119]">{email}</span>
      </p>

      <OtpInput value={code} onChange={setCode} disabled={loading} />

      {error ? (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-center text-sm text-red-600">
          {error}
        </p>
      ) : null}

      {notice ? (
        <p className="rounded-lg bg-green-50 px-4 py-2 text-center text-sm text-green-700">
          {notice}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={loading || code.length !== 6}
        className="w-full rounded-xl bg-[#ae7189] px-6 py-3.5 text-sm font-medium text-white transition hover:bg-[#9a5f77] disabled:opacity-60"
      >
        {loading ? "Verifying…" : "Verify email"}
      </button>

      <div className="flex items-center justify-between text-sm">
        <button
          type="button"
          onClick={handleResend}
          disabled={loading || seconds > 0}
          className="text-[#ae7189] transition hover:underline disabled:cursor-not-allowed disabled:text-[#b9b2a6] disabled:no-underline"
        >
          {seconds > 0 ? `Resend in ${seconds}s` : "Resend code"}
        </button>
        <Link href="/signup" className="text-[#6b675e] hover:text-[#1f2119]">
          Change email
        </Link>
      </div>
    </form>
  );
}