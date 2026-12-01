"use client";

import { useEffect, useState } from "react";

const MAX_BANNERS = 6;

const cardClass =
  "rounded-2xl border border-pink-100 bg-white p-5 shadow-sm sm:p-6";

const inputClass =
  "w-full rounded-xl border border-pink-100 bg-[#fdf2f8]/40 px-3 py-2.5 text-sm text-[#3f1d2e] outline-none transition focus:border-pink-300 focus:bg-white focus:ring-2 focus:ring-pink-100 disabled:opacity-60";

export default function BannersPage() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [banners, setBanners] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const response = await fetch("/api/settings", { cache: "no-store" });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data.error || "Unable to load banners.");
        }

        if (!active) return;

        const saved = Array.isArray(data.settings?.banners)
          ? data.settings.banners
          : [];

        setBanners(
          saved.map((banner) => ({
            image: banner.image || "",
            title: banner.title || "",
            subtitle: banner.subtitle || "",
            link: banner.link || "#products",
            active: banner.active !== false,
          }))
        );
        setLoadError("");
      } catch (err) {
        if (active) setLoadError(err.message || "Unable to load banners.");
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, []);

  function addBanner() {
    setBanners((current) => [
      ...current,
      { image: "", title: "", subtitle: "", link: "#products", active: true },
    ]);
  }

  function updateBanner(index, key, value) {
    setBanners((current) =>
      current.map((banner, i) =>
        i === index ? { ...banner, [key]: value } : banner
      )
    );
  }

  function removeBanner(index) {
    setBanners((current) => current.filter((_, i) => i !== index));
  }

  async function handleBannerUpload(index, event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");

    const body = new FormData();
    body.append("file", file);

    const response = await fetch("/api/admin/upload", { method: "POST", body });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      setError(data.error || "Banner upload failed.");
      return;
    }

    updateBanner(index, "image", data.url);
  }

  async function handleBannersSubmit(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    const cleaned = banners.filter((banner) => banner.image.trim());

    if (banners.length > 0 && cleaned.length === 0) {
      setError("Upload an image for at least one banner before saving.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ banners: cleaned }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || "The changes were not saved.");
      }

      setBanners(cleaned);
      setMessage(
        "Banners saved. Active banners appear in the homepage hero section."
      );
    } catch (err) {
      setError(err.message || "Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="min-w-0 flex-1">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-pink-600">
            Advertisement
          </p>
          <h1 className="font-playfair text-3xl text-[#831843] sm:text-4xl">
            Homepage Banners
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#9d6b82]">
            Upload promotional images for the homepage hero carousel. Only active
            banners are shown, and up to {MAX_BANNERS} banners are allowed.
          </p>
        </div>

        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="rounded-xl border border-pink-200 bg-white px-4 py-2 text-sm font-semibold text-[#831843] shadow-sm transition hover:bg-pink-50"
        >
          View Homepage
        </a>
      </header>

      {loading ? (
        <div className={cardClass}>
          <p className="text-sm text-[#9d6b82]">Loading banners...</p>
        </div>
      ) : loadError ? (
        <div className={cardClass}>
          <p className="text-sm text-rose-600">{loadError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-3 rounded-xl border border-pink-200 bg-white px-4 py-2 text-sm font-semibold text-[#831843] transition hover:bg-pink-50"
          >
            Retry
          </button>
        </div>
      ) : (
        <form onSubmit={handleBannersSubmit} className={cardClass}>
          <SectionHeader
            icon={ImageIcon}
            title="Homepage banners"
            subtitle="Upload promotional images. Only active banners appear on the homepage."
          />

          <div className="mt-5 space-y-4">
            {banners.length === 0 ? (
              <p className="rounded-xl border border-dashed border-pink-200 bg-[#fdf2f8]/40 px-4 py-6 text-center text-xs text-[#9d6b82]">
                No banners yet. Click “Add banner” to create your first one.
              </p>
            ) : null}

            {banners.map((banner, index) => (
              <div
                key={index}
                className="rounded-xl border border-pink-100 bg-[#fdf2f8]/30 p-3"
              >
                <div className="flex flex-col gap-3 sm:flex-row">
                  {banner.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={banner.image}
                      alt=""
                      className="h-24 w-full rounded-lg object-cover sm:w-40"
                    />
                  ) : (
                    <div className="grid h-24 w-full place-items-center rounded-lg bg-white text-[11px] text-[#9d6b82] ring-1 ring-pink-100 sm:w-40">
                      No image
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(event) => handleBannerUpload(index, event)}
                      className="block w-full text-xs text-[#7c4a5e]"
                    />

                    <input
                      type="text"
                      value={banner.title}
                      onChange={(event) =>
                        updateBanner(index, "title", event.target.value)
                      }
                      placeholder="Banner title (optional)"
                      className={inputClass}
                    />

                    <input
                      type="text"
                      value={banner.subtitle}
                      onChange={(event) =>
                        updateBanner(index, "subtitle", event.target.value)
                      }
                      placeholder="Short subtitle (optional)"
                      className={inputClass}
                    />

                    <input
                      type="text"
                      value={banner.link}
                      onChange={(event) =>
                        updateBanner(index, "link", event.target.value)
                      }
                      placeholder="/#products"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs font-medium text-[#5b2b3d]">
                    <input
                      type="checkbox"
                      checked={banner.active}
                      onChange={(event) =>
                        updateBanner(index, "active", event.target.checked)
                      }
                      className="h-4 w-4 accent-[#831843]"
                    />
                    Active
                  </label>

                  <button
                    type="button"
                    onClick={() => removeBanner(index)}
                    className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addBanner}
            disabled={banners.length >= MAX_BANNERS}
            className="mt-4 rounded-xl border border-pink-200 bg-pink-50 px-4 py-2 text-xs font-semibold text-[#831843] transition hover:bg-pink-100 disabled:opacity-50"
          >
            + Add banner ({banners.length}/{MAX_BANNERS})
          </button>

          <FormFooter
            saving={saving}
            message={message}
            error={error}
            label="Save banners"
          />
        </form>
      )}
    </section>
  );
}

function SectionHeader({ icon: Icon, title, subtitle }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-pink-100 text-pink-600">
        <Icon />
      </span>
      <div>
        <h2 className="text-sm font-bold uppercase tracking-wider text-[#831843]">
          {title}
        </h2>
        <p className="mt-0.5 text-xs text-[#9d6b82]">{subtitle}</p>
      </div>
    </div>
  );
}

function FormFooter({ saving, message, error, label }) {
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-pink-50 pt-4">
      <div className="min-w-0 text-xs">
        {error ? (
          <span className="text-rose-600">{error}</span>
        ) : message ? (
          <span className="text-emerald-600">{message}</span>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={saving}
        className="rounded-xl bg-[#831843] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-[#6b1236] disabled:opacity-60"
      >
        {saving ? "Saving..." : label}
      </button>
    </div>
  );
}

function IconBase({ children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function ImageIcon() {
  return (
    <IconBase>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="8.5" cy="10" r="1.5" />
      <path d="m21 15-5-5L5 19" />
    </IconBase>
  );
}
