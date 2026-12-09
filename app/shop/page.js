
import { connection } from "next/server";
import { listProducts } from "@/lib/repo/products";
import { getSettings } from "@/lib/settings";
import ProductCard from "@/components/ProductCard";
import Landingnavbar from "@/components/Landingnavbar";
import LandingFooter from "@/components/LandingFooter";
import Link from "next/link";

export const instant = false;  

export default async function ShopPage({ searchParams }) {
  await connection();
  const { category } = await searchParams;
  const selected = typeof category === "string" ? category : "";
  const [allProducts, settings] = await Promise.all([
    listProducts({ category: selected }),
    getSettings(),
  ]);

  // Exclusive Sale alag section hai — in products ko Shop All aur category
  // pages par nahi dikhana (wo apni Exclusive Sale jagah par dikhte hain).
  const products = allProducts.filter((p) => p.showInHero !== true);

  return (
    <div className="flex min-h-screen flex-col bg-[#fdfcf9]">
     <Landingnavbar storeName={settings.storeName} logo={settings.logo} />

{/* Category links row */}
<div className="border-b border-[#e7e3da] bg-[#fdfcf9]">
  <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-2 px-5 py-4 text-[11px] uppercase tracking-[0.22em] text-[#8b8679] sm:px-8">
    <Link href="/" className="transition hover:text-[#1f2119]">
      Home
    </Link>
    <span className="text-[#b8b0a5]">›</span>
    <Link href="/#new-in" className="transition hover:text-[#1f2119]">
      New In
    </Link>
    <span className="text-[#b8b0a5]">›</span>
    <Link href="/shop" className="font-medium text-[#1f2119]">
      Products
    </Link>
  </div>
</div>

<main className="flex-1">
        <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
          <h1 className="font-playfair text-4xl text-[#1f2119]">
            {selected || "Shop All"}
          </h1>
          <p className="mt-2 text-sm text-[#8b8679]">
            {products.length} Products Found
          </p>

          {selected && (
            <Link
              href="/shop"
              className="mt-3 inline-block text-xs uppercase tracking-[0.18em] text-[#7c6759] underline-offset-4 hover:underline"
            >
              View all products
            </Link>
          )}

          {products.length === 0 ? (
            <p className="mt-10 text-sm text-[#8b8679]">
              There are no products in this category yet.
            </p>
          ) : (
            <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
              {products.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  currency={settings.currency}
                  lowStockLimit={settings.lowStockLimit}
                  allowBackorder={settings.allowBackorder}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <LandingFooter
        storeName={settings.storeName}
        supportEmail={settings.supportEmail}
      />
    </div>
  );
}