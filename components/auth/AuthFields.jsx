"use client";

import { useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/* ── Text input ───────────────────────────── */

 export function AuthInput({
      id,
      label,
      type = "text",
      value,
      onChange,
      onBlur,
      error,
      success,
      autoComplete,
      placeholder,
      disabled,
    }) {
      return (
        <div>
          <label htmlFor={id} className="mb-2 block text-sm font-medium text-[#1f2119]">
            {label}
          </label>
          <input
            id={id}
            type={type}
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            autoComplete={autoComplete}
            placeholder={placeholder}
            disabled={disabled}
            className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-black outline-none transition
            disabled:opacity-60 ${
              error
                ? "border-red-400 ring-2 ring-red-100"
                : success
                ? "border-green-500 ring-2 ring-green-100"
                : "border-[#e5dccf] focus:border-[#ae7189] focus:ring-2 focus:ring-[#ae7189]/20"
            }`}
          />
          {/* Error message */}
          {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
          {/* Success message */}
          {!error && success ? <p className="mt-1 text-xs text-green-600">✓ {success}</p> : null}
        </div>
      );
    }

/* ── Password ─────────────────────────────── */

 export function PasswordField({
      id,
      label,
      value,
      onChange,
      onBlur,
      onFocus,
      error,
      success,
      autoComplete = "new-password",
      placeholder,
      disabled,
      children,
    }) {
      const [visible, setVisible] = useState(false);

      return (
        <div>
          <label htmlFor={id} className="mb-2 block text-sm font-medium text-[#1f2119]">
            {label}
          </label>
          <div
            className={`flex items-center gap-3 rounded-xl border bg-white px-4 py-3 transition ${
              error
                ? "border-red-400 ring-2 ring-red-100"
                : success
                ? "border-green-500 ring-2 ring-green-100"
                : "border-[#e5dccf] focus-within:border-[#ae7189] focus-within:ring-2 focus-within:ring-[#ae7189]/20"
            }`}
          >
            <input
              id={id}
              type={visible ? "text" : "password"}
              value={value}
              onChange={onChange}
              onBlur={onBlur}
              onFocus={onFocus}
              autoComplete={autoComplete}
              placeholder={placeholder}
              disabled={disabled}
              className="w-full bg-transparent text-sm text-black outline-none disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              className="shrink-0 text-[#8b8679] transition hover:text-[#1f2119] focus:outline-none"
              aria-label={visible ? "Hide password" : "Show password"}
              tabIndex={-1}
            >
              {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {/* Error message */}
          {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
          {/* Success message */}
          {!error && success ? <p className="mt-1 text-xs text-green-600">✓ {success}</p> : null}
          {children}
        </div>
      );
    }

/* ── 6-digit OTP ──────────────────────────── */

export function OtpInput({ value = "", onChange, disabled }) {
  const refs = useRef([]);
  const digits = value.padEnd(6, " ").slice(0, 6).split("");

  function setDigit(index, raw) {
    const digit = raw.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[index] = digit;
    onChange(next.join("").replace(/\s/g, "").slice(0, 6));
    if (digit && index < 5) refs.current[index + 1]?.focus();
  }

  function handleKeyDown(event, index) {
    if (event.key === "Backspace" && !digits[index].trim() && index > 0) {
      event.preventDefault();
      const next = [...digits];
      next[index - 1] = " ";
      onChange(next.join("").replace(/\s/g, ""));
      refs.current[index - 1]?.focus();
    }
    if (event.key === "ArrowLeft" && index > 0) refs.current[index - 1]?.focus();
    if (event.key === "ArrowRight" && index < 5) refs.current[index + 1]?.focus();
  }

  function handlePaste(event) {
    const text = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!text) return;
    event.preventDefault();
    onChange(text);
    refs.current[Math.min(text.length, 5)]?.focus();
  }

  return (
    <div className="flex justify-between gap-2" onPaste={handlePaste}>
      {Array.from({ length: 6 }).map((_, index) => (
        <input
          key={index}
          ref={(element) => {
            refs.current[index] = element;
          }}
          value={digits[index].trim()}
          onChange={(event) => setDigit(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(event, index)}
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={1}
          disabled={disabled}
          aria-label={`Digit ${index + 1}`}
          className="h-14 w-full rounded-xl border border-[#e5dccf] bg-white text-center text-xl text-[#1f2119] outline-none transition focus:border-[#ae7189] focus:ring-2 focus:ring-[#ae7189]/20 disabled:opacity-60"
        />
      ))}
    </div>
  );
}