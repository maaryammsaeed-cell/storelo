import { connection } from "next/server";
import { listProducts } from "@/lib/repo/products";
import { getSettings } from "@/lib/settings";
import SearchView from "@/components/search/SearchView";

export const metadata = { title: "Search — Storelo" };
export const instant = false;

export default async function SearchPage() {
  await connection();

  const settings = await getSettings();

  let products = [];
  try {
    products = await listProducts();
  } catch (error) {
    console.error("Search products error:", error.message);
  }

  return (
    <SearchView
      products={products}
      currency={settings.currency}
      lowStockLimit={settings.lowStockLimit}
      allowBackorder={settings.allowBackorder}
    />
  );
}
