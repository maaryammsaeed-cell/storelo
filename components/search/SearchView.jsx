"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, X } from "lucide-react";
import ProductCard from "@/components/ProductCard";

export default function SearchView({
    products,
    currency,
    lowStockLimit,
    allowBackorder,
}) {
    const [query, setQuery] = useState("");
    const inputRef = useRef(null);

    const q = query.trim().toLowerCase();
    
// Newest 6 products as suggestions
const suggestions = useMemo(() => products.slice(0, 6), [products]);

    const results = useMemo(() => {
        if (!q) return products;
        return products.filter((product) =>
            `${product.title} ${product.category || ""}`.toLowerCase().includes(q)
        );
    }, [q, products]);

    function clear() {
        setQuery("");
        inputRef.current?.focus();
    }

    return (
        <div className="min-h-screen bg-[#F3EADF] pb-24">
            {/* Search bar */}
            <div className="sticky top-0 z-20 border-b border-[#E5D5D0] bg-[#F3EADF]/95 px-5 py-3 backdrop-blur sm:px-8">
                <div className="mx-auto flex max-w-3xl items-center gap-3">
                    <Link
                        href="/"
                        aria-label="Go back"
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#2C2523] transition hover:bg-white/60"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </Link>

                    <div className="relative flex-1">
                        <input
                            ref={inputRef}
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Find Your Favourites"
                            autoFocus
                            className="w-full rounded-full border border-[#D9CFC7] bg-white px-5 py-3 pr-20 text-sm text-[#2C2523] outline-none placeholder:text-[#A89F94] focus:border-[#A86B74] focus:ring-2 focus:ring-[#A86B74]/15"
                        />

                        <div className="absolute inset-y-0 right-3 flex items-center gap-1">
                            {query ? (
                                <button
                                    type="button"
                                    onClick={clear}
                                    aria-label="Clear search"
                                    className="grid h-7 w-7 place-items-center rounded-full text-[#A89F94] transition hover:bg-[#F3EADF] hover:text-[#2C2523]"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            ) : null}
                            <Search className="h-5 w-5 text-[#7A6F6B]" />
                        </div>
                    </div>
                </div>
            </div>

            <div className="mx-auto max-w-6xl px-5 pt-6 sm:px-8">
                {q ? (
                    <>
                        <p className="text-sm font-semibold text-[#2C2523]">
                            Results for “{query.trim()}”
                        </p>
                        <p className="mt-1 text-xs text-[#7A6F6B]">
                            {results.length} product{results.length === 1 ? "" : "s"} found
                        </p>

                        {results.length > 0 ? (
                            <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
                                {results.map((product) => (
                                    <ProductCard
                                        key={product.id || product._id}
                                        product={product}
                                        currency={currency}
                                        lowStockLimit={lowStockLimit}
                                        allowBackorder={allowBackorder}
                                    />
                                ))}
                            </div>
                        ) : (
                            <p className="mt-10 rounded-xl border border-dashed border-[#E5D5D0] bg-white/60 px-6 py-10 text-center text-sm text-[#7A6F6B]">
                                No products matched “{query.trim()}”. Try another word.
                            </p>
                        )}
                    </>
                ) : (
                    <>
                        <h2 className="text-base font-semibold text-[#2C2523]">
                            Suggestions For You:
                        </h2>
                        <div className="mt-3 flex flex-col items-start gap-2">
                            {suggestions.map((product) => {
                                const id = product.id || product._id;

                                return (
                                    <Link
                                        key={id}
                                        href={`/products/${id}`}
                                        className="text-left text-sm text-[#3A3330] transition hover:text-[#A86B74]"
                                    >
                                        {product.title}
                                    </Link>
                                );
                            })}
                        </div>

                        <h2 className="mt-10 text-base font-semibold text-[#2C2523]">
                            Need some inspiration?
                        </h2>

                        <div className="mt-5 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
                            {products.map((product) => (
                                <ProductCard
                                    key={product.id || product._id}
                                    product={product}
                                    currency={currency}
                                    lowStockLimit={lowStockLimit}
                                    allowBackorder={allowBackorder}
                                />
                            ))}
                        </div>

                        {products.length === 0 ? (
                            <p className="mt-8 text-center text-sm text-[#7A6F6B]">
                                No products available right now.
                            </p>
                        ) : null}
                    </>
                )}
            </div>
        </div>
    );
}