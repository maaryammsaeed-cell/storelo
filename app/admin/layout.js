
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyToken } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import AdminSidebar from "@/components/admin/AdminSidebar";

export const instant = false;

export default async function AdminLayout({ children }) {
  const cookieStore = await cookies();
  const token = cookieStore.get("admin_token")?.value;
  const admin = token ? await verifyToken(token) : null;

  if (!admin) redirect("/login");

  const settings = await getSettings();

  return (
   <div className="admin-glass-bg relative min-h-screen overflow-x-hidden text-[#3f1d2e] md:flex">
      

      <AdminSidebar
        email={admin.email}
        storeName={settings.storeName}
      />

      <main className="admin-glass-content relative z-10 w-full min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        {children}
      </main>
    </div>
  );
}
