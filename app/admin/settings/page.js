"use client";

import { useEffect, useState } from "react";
import { isValidEmail } from "@/lib/email";

const CURRENCIES = ["USD", "PKR", "EUR", "GBP", "AED"];

const cardClass = "admin-glass-card p-5 sm:p-6";

const inputClass =
  "admin-glass-input w-full px-3.5 py-2.5 text-sm text-[#3f1d2e] outline-none disabled:opacity-60";

const NETWORK_ERROR =
  "A network error occurred. Please check your connection and try again.";

// Uploads one image and returns { url, error }.
async function uploadImage(file) {
  const body = new FormData();
  body.append("file", file);

  try {
    const response = await fetch("/api/admin/upload", { method: "POST", body });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return {
        url: null,
        error: data.error || "Image upload failed. Please try again.",
      };
    }

    return { url: data.url, error: "" };
  } catch {
    return { url: null, error: NETWORK_ERROR };
  }
}

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [store, setStore] = useState({
    storeName: "",
    logo: "",
    supportEmail: "",
    currency: "USD",
    lowStockLimit: "10",
    orderPrefix: "STL",
    allowBackorder: false,
  });

  const [prefs, setPrefs] = useState({
    emailNotifications: true,
    orderNotifications: true,
  });

  // Homepage split section (images + text)
  const [split, setSplit] = useState({
    heading: "",
    text: "",
    buttonLabel: "Shop Now",
    buttonHref: "#products",
    images: [],
    active: true,
  });
  const [savingSplit, setSavingSplit] = useState(false);
  const [splitMessage, setSplitMessage] = useState("");
  const [splitError, setSplitError] = useState("");

  const [profile, setProfile] = useState({ name: "", email: "" });
  const [initialEmail, setInitialEmail] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [passwordForm, setPasswordForm] = useState({
    current: "",
    next: "",
    confirm: "",
  });

  const [savingStore, setSavingStore] = useState(false);
  const [storeMessage, setStoreMessage] = useState("");
  const [storeError, setStoreError] = useState("");

  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsMessage, setPrefsMessage] = useState("");
  const [prefsError, setPrefsError] = useState("");

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const response = await fetch("/api/settings", { cache: "no-store" });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(data.error || "Unable to load settings.");
        }

        if (!active) return;

        const settings = data.settings || {};

        setStore({
          storeName: settings.storeName || "Storelo",
          logo: settings.logo || "",
          supportEmail: settings.supportEmail || "",
          currency: settings.currency || "USD",
          lowStockLimit: String(settings.lowStockLimit ?? 10),
          allowBackorder: settings.allowBackorder === true,
          orderPrefix: settings.orderPrefix || "STL",
        });

        setPrefs({
          emailNotifications: settings.emailNotifications !== false,
          orderNotifications: settings.orderNotifications !== false,
        });

        setProfile({
          name: data.admin?.name || "",
          email: data.admin?.email || "",
        });
        setInitialEmail(data.admin?.email || "");
        setConfirmEmail(data.admin?.email || "");

        const firstSplit = Array.isArray(settings.splits)
          ? settings.splits[0]
          : null;

        setSplit({
          heading: firstSplit?.heading || "",
          text: firstSplit?.text || "",
          buttonLabel: firstSplit?.buttonLabel || "Shop Now",
          buttonHref: firstSplit?.buttonHref || "#products",
          images: Array.isArray(firstSplit?.images)
            ? firstSplit.images.filter(Boolean)
            : [],
          active: firstSplit?.active !== false,
        });

        setLoadError("");
      } catch (error) {
        if (active) {
          setLoadError(error.message || "Unable to load settings.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, []);

  async function saveSettings(payload, setSaving, setMessage, setError) {
    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.error || "Your changes could not be saved. Please try again.");
        return false;
      }

      setMessage("Changes saved successfully.");
      return true;
    } catch {
      setError(NETWORK_ERROR);
      return false;
    } finally {
      setSaving(false);
    }
  }

  // ── Store details ──
  async function handleStoreSubmit(event) {
    event.preventDefault();
    setStoreMessage("");
    setStoreError("");

    const lowStockLimit = Number(store.lowStockLimit);

    if (!store.storeName.trim()) {
      setStoreError("Please enter your store name.");
      return;
    }

    if (!Number.isInteger(lowStockLimit) || lowStockLimit < 0) {
      setStoreError("Low stock limit must be a whole number of 0 or greater.");
      return;
    }

    await saveSettings(
      { ...store, lowStockLimit },
      setSavingStore,
      setStoreMessage,
      setStoreError
    );
  }

  async function handleLogoUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setStoreMessage("");
    setStoreError("");

    const { url, error } = await uploadImage(file);

    if (error) {
      setStoreError(error.replace("Image upload", "Logo upload"));
      return;
    }

    // The uploaded file path is kept in state and is stored in the
    // database when "Save store details" is clicked.
    setStore((current) => ({ ...current, logo: url }));
  }

  // ── Notification preferences ──
  async function handlePrefsSubmit(event) {
    event.preventDefault();

    const saved = await saveSettings(
      prefs,
      setSavingPrefs,
      setPrefsMessage,
      setPrefsError
    );

    // Toggle save hote hi sidebar badges foran update karo
    if (saved) {
      window.dispatchEvent(new Event("storelo:badges-refresh"));
    }
  }

  // ── Admin profile ──
  async function handleProfileSubmit(event) {
    event.preventDefault();
    setProfileMessage("");
    setProfileError("");

    if (!profile.name.trim()) {
      setProfileError("Please enter your display name.");
      return;
    }

    const email = profile.email.trim().toLowerCase();

    if (!isValidEmail(email)) {
      setProfileError("Please enter a valid email address.");
      return;
    }

    const emailChanged = email !== initialEmail.toLowerCase();

    // When the email is changed, the confirmation must match (catches typos).
    if (emailChanged && confirmEmail.trim().toLowerCase() !== email) {
      setProfileError("The email addresses do not match. Please re-enter them.");
      return;
    }

    // The current password is required on every save.
    if (!passwordForm.current) {
      setProfileError("Please enter your current password to save changes.");
      return;
    }

    const wantsPasswordChange = Boolean(
      passwordForm.next || passwordForm.confirm
    );

    if (wantsPasswordChange) {
      if (!passwordForm.next) {
        setProfileError("Please enter a new password.");
        return;
      }
      if (!passwordForm.confirm) {
        setProfileError("Please confirm your new password.");
        return;
      }
      if (passwordForm.next !== passwordForm.confirm) {
        setProfileError("The new password and its confirmation do not match.");
        return;
      }
    }

    const payload = {
      adminName: profile.name.trim(),
      adminEmail: email,
      adminCurrentPassword: passwordForm.current,
    };

    if (wantsPasswordChange) {
      payload.adminNewPassword = passwordForm.next;
      payload.adminConfirmPassword = passwordForm.confirm;
    }

    const ok = await saveSettings(
      payload,
      setSavingProfile,
      setProfileMessage,
      setProfileError
    );

    if (!ok) return;

    // Changing the email or password requires signing in again.
    if (emailChanged || wantsPasswordChange) {
      window.location.href = "/login";
      return;
    }

    setProfile((current) => ({ ...current, name: current.name.trim() }));
    setPasswordForm({ current: "", next: "", confirm: "" });
  }

  // ── Split section ──
  function updateSplit(key, value) {
    setSplit((current) => ({ ...current, [key]: value }));
  }

  function addSplitImage() {
    setSplit((current) => ({ ...current, images: [...current.images, ""] }));
  }

  function removeSplitImage(index) {
    setSplit((current) => ({
      ...current,
      images: current.images.filter((_, i) => i !== index),
    }));
  }

  async function handleSplitImageUpload(index, event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setSplitMessage("");
    setSplitError("");

    const { url, error } = await uploadImage(file);

    if (error) {
      setSplitError(error);
      return;
    }

    setSplit((current) => ({
      ...current,
      images: current.images.map((img, i) => (i === index ? url : img)),
    }));
  }

  async function handleSplitSubmit(event) {
    event.preventDefault();
    setSplitMessage("");
    setSplitError("");

    const images = split.images.filter((img) => img && img.trim());

    if (images.length === 0 && !split.heading.trim()) {
      setSplitError("Please upload at least one image or enter a heading.");
      return;
    }

    const ok = await saveSettings(
      {
        splits: [
          {
            heading: split.heading,
            text: split.text,
            buttonLabel: split.buttonLabel || "Shop Now",
            buttonHref: split.buttonHref || "#products",
            images,
            active: split.active,
          },
        ],
      },
      setSavingSplit,
      setSplitMessage,
      setSplitError
    );

    if (ok) {
      setSplit((current) => ({ ...current, images }));
    }
  }

  const initial = (profile.name || "A").trim().charAt(0).toUpperCase();

  return (
    <section className="min-w-0 flex-1">
      <header className="mb-6">
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-pink-600">
          Workspace
        </p>
        <h1 className="font-playfair text-3xl text-[#831843] sm:text-4xl">
          Settings
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[#9d6b82]">
          Manage your store settings, stay updated with important alerts, and
          keep your profile information up to date.
        </p>
      </header>

      {loadError && (
        <div className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="admin-glass-card h-80 animate-pulse" />
          <div className="space-y-5">
            <div className="admin-glass-card h-52 animate-pulse" />
            <div className="admin-glass-card h-52 animate-pulse" />
          </div>
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          {/* ---------------- Left ---------------- */}
          <div className="space-y-5">
            {/* Store details */}
            <form onSubmit={handleStoreSubmit} className={cardClass}>
              <SectionHeader
                icon={StoreIcon}
                title="Store details"
                subtitle="This information will be displayed on your storefront."
              />

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field label="Store name">
                  <input
                    type="text"
                    value={store.storeName}
                    onChange={(event) =>
                      setStore((current) => ({
                        ...current,
                        storeName: event.target.value,
                      }))
                    }
                    placeholder="Storelo"
                    className={inputClass}
                  />
                </Field>

                <Field label="Support email">
                  <input
                    type="email"
                    value={store.supportEmail}
                    onChange={(event) =>
                      setStore((current) => ({
                        ...current,
                        supportEmail: event.target.value,
                      }))
                    }
                    placeholder="support@storelo.com"
                    className={inputClass}
                  />
                </Field>

                <Field label="Store logo">
                  <div className="flex items-center gap-4">
                    {store.logo ? (
                      <img
                        src={store.logo}
                        alt="Store logo"
                        className="h-14 w-14 rounded-xl object-cover ring-1 ring-pink-100"
                      />
                    ) : (
                      <span className="grid h-14 w-14 place-items-center rounded-xl bg-pink-50 text-[10px] text-pink-400">
                        No logo
                      </span>
                    )}

                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="text-sm"
                    />
                  </div>
                </Field>

                <Field label="Currency">
                  <select
                    value={store.currency}
                    onChange={(event) =>
                      setStore((current) => ({
                        ...current,
                        currency: event.target.value,
                      }))
                    }
                    className={inputClass}
                  >
                    {CURRENCIES.map((currency) => (
                      <option key={currency} value={currency}>
                        {currency}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Low stock limit">
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={store.lowStockLimit}
                    onChange={(event) =>
                      setStore((current) => ({
                        ...current,
                        lowStockLimit: event.target.value,
                      }))
                    }
                    placeholder="10"
                    className={inputClass}
                  />
                </Field>

                {/* as="div" avoids nesting one <label> inside another */}
                <Field label="Allow backorders" as="div">
                  <label className="flex items-center gap-2 text-sm text-[#3f1d2e]">
                    <input
                      type="checkbox"
                      checked={store.allowBackorder}
                      onChange={(event) =>
                        setStore((current) => ({
                          ...current,
                          allowBackorder: event.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded border-pink-200"
                    />
                    Allow orders when stock is 0
                  </label>
                  <p className="mt-1 text-[11px] text-[#9d6b82]">
                    This applies only to products that have their own backorder
                    option enabled.
                  </p>
                </Field>

                <Field label="Order prefix">
                  <input
                    type="text"
                    value={store.orderPrefix}
                    onChange={(event) =>
                      setStore((current) => ({
                        ...current,
                        orderPrefix: event.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="STL"
                    maxLength={5}
                    className={inputClass}
                  />
                </Field>
              </div>

              <FormFooter
                saving={savingStore}
                message={storeMessage}
                error={storeError}
                label="Save store details"
              />
            </form>

            {/* Split section */}
            <form onSubmit={handleSplitSubmit} className={cardClass}>
              <SectionHeader
                icon={ImageIcon}
                title="Split section"
                subtitle="Images are stacked vertically on the left, with the heading and text on the right. Displayed on the homepage above the products section."
              />

              <div className="mt-5 space-y-4">
                <Field label="Heading">
                  <input
                    type="text"
                    value={split.heading}
                    onChange={(event) =>
                      updateSplit("heading", event.target.value)
                    }
                    placeholder="Ready to Wear"
                    className={inputClass}
                  />
                </Field>

                <Field label="Paragraph">
                  <textarea
                    rows={3}
                    value={split.text}
                    onChange={(event) => updateSplit("text", event.target.value)}
                    placeholder="Experience the quintessence of enduring artistry..."
                    className={inputClass}
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Button label">
                    <input
                      type="text"
                      value={split.buttonLabel}
                      onChange={(event) =>
                        updateSplit("buttonLabel", event.target.value)
                      }
                      placeholder="Shop Now"
                      className={inputClass}
                    />
                  </Field>

                  <Field label="Button link">
                    <input
                      type="text"
                      value={split.buttonHref}
                      onChange={(event) =>
                        updateSplit("buttonHref", event.target.value)
                      }
                      placeholder="#products"
                      className={inputClass}
                    />
                  </Field>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold text-[#7c4a5e]">
                    Images (maximum 3)
                  </p>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {split.images.map((img, index) => (
                      <div key={index} className="space-y-1">
                        {img ? (
                          <img
                            src={img}
                            alt={`Split section image ${index + 1}`}
                            className="h-28 w-full rounded-lg object-cover"
                          />
                        ) : (
                          <div className="grid h-28 w-full place-items-center rounded-lg bg-white text-[11px] text-[#9d6b82] ring-1 ring-pink-100">
                            No image
                          </div>
                        )}

                        <input
                          type="file"
                          accept="image/*"
                          onChange={(event) =>
                            handleSplitImageUpload(index, event)
                          }
                          className="block w-full text-[10px] text-[#7c4a5e]"
                        />

                        <button
                          type="button"
                          onClick={() => removeSplitImage(index)}
                          className="w-full rounded-lg border border-rose-200 py-1 text-[10px] font-medium text-rose-600 transition hover:bg-rose-50"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={addSplitImage}
                    disabled={split.images.length >= 3}
                    className="admin-glass-pill mt-3 px-4 py-2 text-xs font-semibold text-[#831843] disabled:opacity-50"
                  >
                    + Add image
                  </button>
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-[#5b2b3d]">
                  <input
                    type="checkbox"
                    checked={split.active}
                    onChange={(event) =>
                      updateSplit("active", event.target.checked)
                    }
                    className="h-4 w-4 accent-[#831843]"
                  />
                  Active (Visible on homepage)
                </label>
              </div>

              <FormFooter
                saving={savingSplit}
                message={splitMessage}
                error={splitError}
                label="Save split section"
              />
            </form>
          </div>

          {/* ---------------- Right ---------------- */}
          <aside className="space-y-5">
            {/* Profile */}
            <form onSubmit={handleProfileSubmit} className={cardClass}>
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-pink-200 to-[#e7b7c8] font-playfair text-xl font-bold text-[#831843]">
                  {initial}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#831843]">
                    {profile.name || "Admin"}
                  </p>
                  <p className="truncate text-xs text-[#9d6b82]">
                    {profile.email}
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                <Field label="Display name">
                  <input
                    type="text"
                    value={profile.name}
                    onChange={(event) =>
                      setProfile((current) => ({
                        ...current,
                        name: event.target.value,
                      }))
                    }
                    placeholder="Storelo Admin"
                    className={inputClass}
                  />
                </Field>

                <Field label="Email">
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(event) =>
                      setProfile((current) => ({
                        ...current,
                        email: event.target.value,
                      }))
                    }
                    placeholder="admin@storelo.com"
                    className={inputClass}
                  />
                </Field>

                <Field label="Confirm email">
                  <input
                    type="email"
                    value={confirmEmail}
                    onChange={(event) => setConfirmEmail(event.target.value)}
                    placeholder="admin@storelo.com"
                    className={inputClass}
                  />
                  <p className="mt-1 text-[11px] text-[#9d6b82]">
                    When changing your email address, both fields must match
                    exactly.
                  </p>
                </Field>

                <div className="border-t border-pink-100 pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#9d6b82]">
                    Change password
                  </p>
                  <p className="mt-1 text-[11px] text-[#9d6b82]">
                    Your current password is required to save any changes.
                    Leave the new password fields blank if you do not wish to
                    change your password.
                  </p>

                  <div className="mt-3 space-y-3">
                    <Field label="Current password">
                      <input
                        type="password"
                        value={passwordForm.current}
                        onChange={(event) =>
                          setPasswordForm((current) => ({
                            ...current,
                            current: event.target.value,
                          }))
                        }
                        autoComplete="current-password"
                        required
                        className={inputClass}
                      />
                    </Field>

                    <Field label="New password">
                      <input
                        type="password"
                        value={passwordForm.next}
                        onChange={(event) =>
                          setPasswordForm((current) => ({
                            ...current,
                            next: event.target.value,
                          }))
                        }
                        autoComplete="new-password"
                        className={inputClass}
                      />
                    </Field>

                    <Field label="Confirm new password">
                      <input
                        type="password"
                        value={passwordForm.confirm}
                        onChange={(event) =>
                          setPasswordForm((current) => ({
                            ...current,
                            confirm: event.target.value,
                          }))
                        }
                        autoComplete="new-password"
                        className={inputClass}
                      />
                    </Field>
                  </div>
                </div>
              </div>

              <FormFooter
                saving={savingProfile}
                message={profileMessage}
                error={profileError}
                label="Save profile"
              />
            </form>

            {/* Preferences */}
            <form onSubmit={handlePrefsSubmit} className={cardClass}>
              <SectionHeader
                icon={BellIcon}
                title="Notifications"
                subtitle="Choose which notifications you want to receive."
              />

              <div className="mt-4 space-y-3">
                <ToggleRow
                  title="Email notifications"
                  hint="Receive email alerts for new orders."
                  checked={prefs.emailNotifications}
                  onChange={(value) =>
                    setPrefs((current) => ({
                      ...current,
                      emailNotifications: value,
                    }))
                  }
                />

                <ToggleRow
                  title="Order alerts"
                  hint="Receive a notification for every new order."
                  checked={prefs.orderNotifications}
                  onChange={(value) =>
                    setPrefs((current) => ({
                      ...current,
                      orderNotifications: value,
                    }))
                  }
                />
              </div>

              <FormFooter
                saving={savingPrefs}
                message={prefsMessage}
                error={prefsError}
                label="Save preferences"
              />
            </form>

            {/* Summary */}
            <div className="admin-glass-card p-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#831843]">
                Quick summary
              </h2>

              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#9d6b82]">Store</dt>
                  <dd className="truncate font-semibold text-[#5b2b3d]">
                    {store.storeName || "—"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#9d6b82]">Currency</dt>
                  <dd className="font-semibold text-[#5b2b3d]">
                    {store.currency}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#9d6b82]">Order prefix</dt>
                  <dd className="font-semibold text-[#5b2b3d]">
                    {store.orderPrefix}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 rounded-xl bg-white/50 px-3 py-2 text-[11px] leading-5 text-[#9d6b82] ring-1 ring-white/80">
                These settings are saved in the MongoDB{" "}
                <strong>settings</strong> collection.
              </p>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}

/* ---------------- Helpers ---------------- */

// Use as="div" when the children already contain a <label>.
function Field({ label, children, as: Wrapper = "label" }) {
  return (
    <Wrapper className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#7c4a5e]">
        {label}
      </span>
      {children}
    </Wrapper>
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
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/60 pt-4">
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
        className="admin-glass-button px-4 py-2.5 text-sm font-medium disabled:opacity-60"
      >
        {saving ? "Saving..." : label}
      </button>
    </div>
  );
}

function ToggleRow({ title, hint, checked, onChange }) {
  return (
    <label className="admin-glass-input flex cursor-pointer items-center justify-between gap-3 p-3">
      <span>
        <span className="block text-sm font-medium text-[#5b2b3d]">
          {title}
        </span>
        <span className="block text-xs text-[#9d6b82]">{hint}</span>
      </span>

      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-5 w-5 shrink-0 accent-[#831843]"
      />
    </label>
  );
}

/* ---------------- Icons ---------------- */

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

function StoreIcon() {
  return (
    <IconBase>
      <path d="M3 9.5 4.5 4h15L21 9.5" />
      <path d="M4 9.5V20h16V9.5" />
      <path d="M9 20v-6h6v6" />
    </IconBase>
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

function BellIcon() {
  return (
    <IconBase>
      <path d="M18 8a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7" />
      <path d="M10.5 20a2 2 0 0 0 3 0" />
    </IconBase>
  );
}