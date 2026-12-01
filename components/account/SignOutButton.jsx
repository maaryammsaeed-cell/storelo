"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, ChevronRight } from "lucide-react";

export default function SignOutButton({ variant = "card" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleSignOut() {
    setBusy(true);
    try {
      await fetch("/api/auth/customer/signout", { method: "POST" });
      router.replace("/");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  if (variant === "sidebar") {
    return (
      <button
        type="button"
        onClick={handleSignOut}
        disabled={busy}
        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[12px] font-medium text-[#8e8a80] transition hover:bg-[#fff1f3] hover:text-[#b43b56] disabled:opacity-60"
      >
        <LogOut className="h-4 w-4 shrink-0 text-[#b43b56]" strokeWidth={1.8} />
        <span>{busy ? "Signing out..." : "Sign Out"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={busy}
      className="group flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-[#faf7f2] disabled:opacity-60"
    >
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600 transition group-hover:scale-105">
        <LogOut className="h-5 w-5" strokeWidth={1.8} />
      </div>
      <span className="flex-1">
        <span className="block text-sm font-semibold text-[#1f2119]">Sign Out</span>
        <span className="mt-0.5 block text-xs text-[#8b8679]">
          {busy ? "Signing out..." : "Safely sign out from your account session"}
        </span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-[#b9b2a6] transition group-hover:translate-x-0.5" />
    </button>
  );
}
