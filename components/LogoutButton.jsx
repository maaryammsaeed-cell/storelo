"use client";

import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      onClick={handleLogout}
      className="admin-glass-pill w-full px-4 py-2.5 text-sm font-medium text-[#9d174d]"
    >
      Logout
    </button>
  );
}