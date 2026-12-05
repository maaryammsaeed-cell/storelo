import { connection } from "next/server";
import { getSettings } from "@/lib/settings";
import Landingnavbar from "@/components/Landingnavbar";
import LandingFooter from "@/components/LandingFooter";

export default async function StorefrontPageShell({ children }) {
  await connection();
  const settings = await getSettings();

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#1f2119]">
      <Landingnavbar storeName={settings.storeName} logo={settings.logo} />
      <main className="flex-1">{children}</main>
      <LandingFooter
        storeName={settings.storeName}
        supportEmail={settings.supportEmail}
      />
    </div>
  );
}
