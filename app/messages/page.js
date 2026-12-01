import { connection } from "next/server";
import MessagesSection from "@/components/MessagesSection";

export const instant = false;

export default async function MessagesPage() {
  await connection();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <main className="flex-1">
        <MessagesSection />
      </main>
    </div>
  );
}
