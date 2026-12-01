import { NextResponse } from "next/server";
import { listProducts } from "@/lib/repo/products";

// GET /api/exclusive-sale
// EXCLUSIVE SALE section ke liye sirf woh ASLI products jo admin ne
// "EXCLUSIVE SALE" page se select kiye hain. Stock/price sab live Product se aata hai.
export async function GET() {
  const products = await listProducts();

  const hero = products
    .filter((product) => product.showInHero === true)
    .sort((a, b) => Number(a.heroOrder || 0) - Number(b.heroOrder || 0))
    .slice(0, 6);

  return NextResponse.json(hero);
}
