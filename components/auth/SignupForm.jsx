"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthInput, PasswordField } from "./AuthFields";
import { Check } from "lucide-react";

// ─────────────────────────────────────────────────────────────
// 1. Password Criteria & Validation Rules
// ─────────────────────────────────────────────────────────────
const PASSWORD_CRITERIA = [
  { id: "length", label: "At least 8 characters", check: (p) => p.length >= 8 },
  { id: "upper", label: "At least one uppercase letter (A-Z)", check: (p) => /[A-Z]/.test(p) },
  { id: "lower", label: "At least one lowercase letter (a-z)", check: (p) => /[a-z]/.test(p) },
  { id: "number", label: "At least one number (0-9)", check: (p) => /[0-9]/.test(p) },
  { id: "special", label: "At least one special character (!@#$%^&*)", check: (p) => /[!@#$%^&*]/.test(p) },
];

function validateField(name, value, allForm) {
  switch (name) {
    case "name":
      if (!value.trim()) return "Full name is required.";
      if (value.trim().length < 3) return "Name must be at least 3 characters.";
      return "";

    case "email":
      if (!value.trim()) return "Email is required.";
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value.trim())) return "Please enter a valid email address.";
      return "";

    case "password":
      if (!value) return "Password is required.";
      const allPassed = PASSWORD_CRITERIA.every((c) => c.check(value));
      if (!allPassed) return "Password must meet all criteria below.";
      return "";

    case "confirmPassword":
      if (!value) return "Please confirm your password.";
      if (value !== allForm.password) return "Passwords do not match.";
      return "";

    default:
      return "";
  }
}

export default function SignupForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "";

  // Form input fields
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [touched, setTouched] = useState({
    name: false,
    email: false,
    password: false,
    confirmPassword: false,
  });

  const [passwordFocused, setPasswordFocused] = useState(false);

  // Live Email API Check
  const [emailStatus, setEmailStatus] = useState({
    checking: false,
    error: "",
    success: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Debounced email check
  useEffect(() => {
    const rawEmail = form.email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isValidFormat = Boolean(rawEmail && emailRegex.test(rawEmail));

    if (!isValidFormat) return;

    let isMounted = true;
    const timer = setTimeout(async () => {
      setEmailStatus({ checking: true, error: "", success: "" });

      try {
        const res = await fetch(
          `/api/auth/customer/signup?email=${encodeURIComponent(rawEmail)}`
        );
        const data = await res.json();

        if (!isMounted) return;

        if (data.exists) {
          setEmailStatus({
            checking: false,
            error: "This email is already registered.",
            success: "",
          });
        } else {
          setEmailStatus({
            checking: false,
            error: "",
            success: "Email is available!",
          });
        }
      } catch {
        if (isMounted) {
          setEmailStatus({ checking: false, error: "", success: "" });
        }
      }
    }, 500);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [form.email]);

  function update(key) {
    return (event) => {
      const val = event.target.value;
      setForm((prev) => ({ ...prev, [key]: val }));
      setTouched((prev) => ({ ...prev, [key]: true }));

      if (key === "email") {
        setEmailStatus({ checking: false, error: "", success: "" });
      }
    };
  }

  function handleBlur(key) {
    return () => {
      setTouched((prev) => ({ ...prev, [key]: true }));
      if (key === "password") {
        setPasswordFocused(false);
      }
    };
  }

  // ─────────────────────────────────────────────────────────────
  // Real-time Password Strength & Criteria Analysis
  // ─────────────────────────────────────────────────────────────
  const criteriaResults = PASSWORD_CRITERIA.map((criterion) => ({
    ...criterion,
    met: criterion.check(form.password),
  }));

  const metCount = criteriaResults.filter((c) => c.met).length;
  const isPasswordComplete = metCount === PASSWORD_CRITERIA.length;

  const getStrengthData = () => {
    if (!form.password) {
      return { label: "", textClass: "", barColor: "bg-[#e5dccf]", activeSegments: 0 };
    }
    if (metCount <= 2) {
      return { label: "Weak", textClass: "text-rose-500", barColor: "bg-rose-500", activeSegments: 1 };
    }
    if (metCount === 3) {
      return { label: "Fair", textClass: "text-amber-500", barColor: "bg-amber-500", activeSegments: 2 };
    }
    if (metCount === 4) {
      return { label: "Good", textClass: "text-blue-500", barColor: "bg-blue-500", activeSegments: 3 };
    }
    return { label: "Strong", textClass: "text-emerald-600", barColor: "bg-emerald-500", activeSegments: 4 };
  };

  const strength = getStrengthData();
  const showPasswordRules = passwordFocused || Boolean(form.password);

  // Field errors / success
  const nameError = touched.name ? validateField("name", form.name, form) : "";
  const nameSuccess = touched.name && !nameError && form.name ? "Name looks valid" : "";

  const formatEmailError = touched.email ? validateField("email", form.email, form) : "";
  const emailError = formatEmailError || emailStatus.error;
  const emailSuccess = emailStatus.checking
    ? "Checking availability…"
    : !emailError && emailStatus.success
    ? emailStatus.success
    : "";

  // Password validation state
  let passwordError = "";
  let passwordSuccess = "";
  if (touched.password) {
    if (!form.password) {
      passwordError = "Password is required.";
    } else if (!isPasswordComplete && !passwordFocused) {
      passwordError = "Password must meet all requirements below.";
    } else if (isPasswordComplete) {
      passwordSuccess = "Strong password!";
    }
  }

  // Confirm password validation state
  let confirmError = "";
  let confirmSuccess = "";
  if (form.confirmPassword) {
    if (form.confirmPassword === form.password) {
      confirmSuccess = "Passwords match!";
    } else if (touched.confirmPassword || form.confirmPassword.length >= form.password.length) {
      confirmError = "Passwords do not match.";
    }
  } else if (touched.confirmPassword) {
    confirmError = "Please confirm your password.";
  }

  // ─────────────────────────────────────────────────────────────
  // Form Submit Handler
  // ─────────────────────────────────────────────────────────────
  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    setTouched({
      name: true,
      email: true,
      password: true,
      confirmPassword: true,
    });

    const errName = validateField("name", form.name, form);
    const errPass = validateField("password", form.password, form);
    const errConfirm = validateField("confirmPassword", form.confirmPassword, form);

    if (errName || emailError || errPass || errConfirm || emailStatus.checking) {
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/customer/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (response.status === 429 && data.retryAfter) {
          setError(`${data.message} Try again in ${data.retryAfter}s.`);
        } else {
          setError(data.message || "Could not create your account.");
        }
        return;
      }

      const query = new URLSearchParams({
        email: form.email.trim().toLowerCase(),
      });
      if (next) query.set("next", next);

      router.push(`/verify-email?${query.toString()}`);
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {/* 1. Full Name Field */}
      <AuthInput
        id="name"
        label="Full name"
        value={form.name}
        onChange={update("name")}
        onBlur={handleBlur("name")}
        error={nameError}
        success={nameSuccess}
        autoComplete="name"
        disabled={loading}
        placeholder="Ali Khan"
      />

      {/* 2. Email Field */}
      <AuthInput
        id="email"
        label="Email"
        type="email"
        value={form.email}
        onChange={update("email")}
        onBlur={handleBlur("email")}
        error={emailError}
        success={emailSuccess}
        autoComplete="email"
        disabled={loading}
        placeholder="you@example.com"
      />

      {/* 3. Password Field with Professional Real-time Meter & Checklist */}
      <div>
        <PasswordField
          id="password"
          label="Password"
          value={form.password}
          onChange={update("password")}
          onFocus={() => setPasswordFocused(true)}
          onBlur={handleBlur("password")}
          error={passwordError}
          success={passwordSuccess}
          disabled={loading}
          placeholder="At least 8 characters"
        />

        {/* Professional Real-time Validation Card */}
        {showPasswordRules && (
          <div className="mt-2.5 rounded-xl border border-[#ece4d8] bg-[#faf8f5] p-3.5 transition-all">
            {/* Strength Meter Header & 4-Segment Bar */}
            {form.password && (
              <div className="mb-3">
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#5c574c]">Password Strength</span>
                  <span className={`font-semibold ${strength.textClass}`}>{strength.label}</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5 h-1.5">
                  {[1, 2, 3, 4].map((step) => {
                    const isActive = step <= strength.activeSegments;
                    return (
                      <div
                        key={step}
                        className={`h-full rounded-full transition-all duration-300 ${
                          isActive ? strength.barColor : "bg-[#e5dccf]/60"
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* Checklist of Requirements */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-[#7a7468]">Must include:</p>
              <ul className="space-y-1.5 text-xs">
                {criteriaResults.map((criterion) => (
                  <li
                    key={criterion.id}
                    className={`flex items-center gap-2 transition-colors duration-150 ${
                      criterion.met
                        ? "text-emerald-700 font-medium"
                        : "text-[#7a7468]"
                    }`}
                  >
                    {criterion.met ? (
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                        <Check className="h-3 w-3" strokeWidth={3} />
                      </span>
                    ) : (
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#ccc4b5]" />
                      </span>
                    )}
                    <span>{criterion.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* 4. Confirm Password Field */}
      <PasswordField
        id="confirmPassword"
        label="Confirm password"
        value={form.confirmPassword}
        onChange={update("confirmPassword")}
        onBlur={handleBlur("confirmPassword")}
        error={confirmError}
        success={confirmSuccess}
        disabled={loading}
        placeholder="Repeat your password"
      />

      {/* Server general error */}
      {error ? (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>
      ) : null}

      {/* Submit Button */}
      <button
        type="submit"
        disabled={loading || emailStatus.checking}
        className="w-full rounded-xl bg-[#ae7189] px-6 py-3.5 text-sm font-medium text-white transition hover:bg-[#9a5f77] disabled:opacity-60"
      >
        {loading ? "Sending code…" : "Create account"}
      </button>

      <p className="pt-2 text-center text-sm text-[#6b675e]">
        Already have an account?{" "}
        <Link href="/signin" className="font-medium text-[#ae7189] hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
