"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";

const WishlistContext = createContext(null);

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used within WishlistProvider");
  }
  return context;
}

export default function WishlistProvider({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [productIds, setProductIds] = useState([]);
  const [pendingIds, setPendingIds] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [updateError, setUpdateError] = useState(false);
  const wishlistRevision = useRef(0);
  // State closure mein purani ho sakti hai, isliye double-click guard ref se
  const pendingRef = useRef(new Set());

  // ── Load ──
  useEffect(() => {
    let cancelled = false;
    const revisionAtLoadStart = wishlistRevision.current;

    async function loadWishlist() {
      // isLoaded ko dobara false nahi karte: har page change par hearts flicker karte the
      setLoadError(false);

      try {
        const response = await fetch("/api/account/wishlist", {
          cache: "no-store",
        });

        if (response.status === 401) {
          if (!cancelled) setProductIds([]);
          return;
        }
        if (!response.ok) {
          throw new Error(`Wishlist request failed (${response.status})`);
        }

        const data = await response.json();
        if (!Array.isArray(data.productIds)) {
          throw new Error("Wishlist response is invalid");
        }
        if (!cancelled && revisionAtLoadStart === wishlistRevision.current) {
          setProductIds(data.productIds.map(String));
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Unable to load wishlist", error);
          setLoadError(true);
        }
      } finally {
        if (!cancelled) setIsLoaded(true);
      }
    }

    loadWishlist();
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  // Update error message kuch der baad khud hat jaye
  useEffect(() => {
    if (!updateError) return;
    const timer = setTimeout(() => setUpdateError(false), 4000);
    return () => clearTimeout(timer);
  }, [updateError]);

  // ── Toggle ──
  // Return: true (saved) / false (removed) / null (fail ya ignore)
  const updateWishlist = useCallback(
    async (productId) => {
      const id = String(productId);

      // Same product par request chal rahi ho to dobara toggle na karein
      if (pendingRef.current.has(id)) return null;
      pendingRef.current.add(id);

      setPendingIds((current) => [...new Set([...current, id])]);
      setUpdateError(false);

      try {
        const response = await fetch("/api/account/wishlist", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId: id }),
        });

        if (response.status === 401) {
          router.push("/signin?next=/account/wishlist");
          return null;
        }
        if (!response.ok) {
          throw new Error(`Wishlist update failed (${response.status})`);
        }

        const data = await response.json();
        if (typeof data.saved !== "boolean") {
          throw new Error("Wishlist update response is invalid");
        }

        wishlistRevision.current += 1;
        setProductIds((current) =>
          data.saved
            ? [...new Set([...current, id])]
            : current.filter((savedId) => savedId !== id)
        );
        setLoadError(false);
        router.refresh();
        return data.saved;
      } catch (error) {
        console.error("Unable to update wishlist", error);
        setUpdateError(true);
        return null;
      } finally {
        pendingRef.current.delete(id);
        setPendingIds((current) =>
          current.filter((pendingId) => pendingId !== id)
        );
      }
    },
    [router]
  );

  const value = useMemo(
    () => ({ productIds, pendingIds, isLoaded, updateWishlist }),
    [productIds, pendingIds, isLoaded, updateWishlist]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
      {loadError || updateError ? (
        <div
          role="alert"
          className="fixed bottom-4 right-4 z-[100] rounded-lg bg-[#2C2523] px-4 py-3 text-sm text-white shadow-lg"
        >
          {updateError
            ? "Wishlist update nahi ho saki. Dobara try karein."
            : "Wishlist load nahi ho saki. Page refresh karke dobara try karein."}
        </div>
      ) : null}
    </WishlistContext.Provider>
  );
}
