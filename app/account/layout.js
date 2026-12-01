import { connection } from "next/server";
import {
  getCustomerSession,
  publicCustomer,
} from "@/lib/customerAuth";
import { getSettings } from "@/lib/settings";
import Landingnavbar from "@/components/Landingnavbar";
import AccountSidebar from "@/components/account/AccountSidebar";

export const instant = false;

export default async function AccountLayout({ children }) {
  await connection();

  const customer = await getCustomerSession();

  const settings = await getSettings();

  return (
    <div className="min-h-screen bg-[#f7f5f1]">
      <Landingnavbar storeName={settings.storeName} logo={settings.logo} />

      <div className="lg:flex lg:items-stretch">
        <AccountSidebar customer={publicCustomer(customer)} />
        <main className="min-w-0 flex-1 px-4 pb-10 pt-5 sm:px-6 lg:px-10 lg:pb-10 lg:pt-8">
          {children}
        </main>
      </div>
    </div>
  );
}
