"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";

// Subscribed Mail List aakhri dafa kab dekhi gayi (naye subscribers ka badge isi se clear hota hai)
const SUBSCRIBERS_SEEN_KEY = "storelo_subscribers_seen_at_v2";

const navItems = [
  { label: "Dashboard Overview", href: "/admin", icon: "grid" },
  {
    label: "Products",
    icon: "box",
    baseHref: "/admin/products",
    subItems: [
      { label: "View", href: "/admin/products" },
      { label: "Manage", href: "/admin/products/manage" },
      { label: "Bulk Import", href: "/admin/products/bulk-import" },
      { label: "Bulk Export", href: "/admin/products/bulk-export" },
    ],
  },
  {
    label: "Inventory",
    icon: "layers",
    baseHref: "/admin/inventory",
    subItems: [
      { label: "View", href: "/admin/inventory" },
      { label: "Manage", href: "/admin/inventory/manage" },
    ],
  },
  {
    label: "Orders",
    icon: "receipt",
    baseHref: "/admin/orders",
    subItems: [
      { label: "All Orders", href: "/admin/orders" },
      { label: "Pending", href: "/admin/orders/pending", badge: "orders" },
      { label: "Confirmed", href: "/admin/orders/confirmed" },
      { label: "Processing", href: "/admin/orders/processing" },
      { label: "Ready for Delivery", href: "/admin/orders/ready-for-delivery" },
      { label: "On the Way", href: "/admin/orders/on-the-way" },
      { label: "Delivered", href: "/admin/orders/delivered" },
      { label: "Manage", href: "/admin/orders/manage" },
    ],
  },
  {
    label: "Customers",
    icon: "users",
    baseHref: "/admin/customers",
    subItems: [
      { label: "View", href: "/admin/customers" },
      { label: "Manage", href: "/admin/customers/manage" },
    ],
  },
  {
    label: "Deliverymen",
    icon: "truck",
    baseHref: "/admin/deliverymen",
    subItems: [
      { label: "Add Delivery Man", href: "/admin/deliverymen/add" },
      { label: "Deliverymen List", href: "/admin/deliverymen" },
    ],
  },
  {
    label: "Advertisement",
    icon: "chart",
    baseHref: "/admin/advertising/banners",
    subItems: [{ label: "Banners", href: "/admin/advertising/banners" }],
  },
  {
    label: "Employees",
    icon: "users",
    baseHref: "/admin/employees",
    subItems: [
      { label: "Employee Role", href: "/admin/employee-roles" },
      { label: "Add New", href: "/admin/employees/add" },
      { label: "Employees List", href: "/admin/employees" },
    ],
  },

  { label: "EXCLUSIVE SALE", href: "/admin/exclusive-sale", icon: "star" },
  { label: "Customer Requests", href: "/admin/customer-requests", icon: "inbox" },
  { label: "Subscribed Mail List", href: "/admin/subscribed-mails", icon: "mail" },
  { type: "section", label: "Business Management" },
  { label: "Collect Cash", href: "/admin/collect-cash", icon: "cash" },
  { label: "Notifications", href: "/admin/notifications", icon: "chart" },
  { label: "Settings", href: "/admin/settings", icon: "settings" },
];

function NavIcon({ name }) {
  const props = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className: "h-5 w-5 shrink-0",
    "aria-hidden": "true",
  };

  if (name === "grid") {
    return (
      <svg {...props}>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    );
  }

  if (name === "box") {
    return (
      <svg {...props}>
        <path d="m21 8-9-5-9 5 9 5 9-5Z" />
        <path d="M3 8v8l9 5 9-5V8" />
        <path d="M12 13v8" />
      </svg>
    );
  }

  if (name === "layers") {
    return (
      <svg {...props}>
        <path d="m12 3 9 5-9 5-9-5 9-5Z" />
        <path d="m3 12 9 5 9-5" />
        <path d="m3 16 9 5 9-5" />
      </svg>
    );
  }

  if (name === "receipt") {
    return (
      <svg {...props}>
        <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
        <path d="M9 8h6M9 12h6" />
      </svg>
    );
  }

  if (name === "users") {
    return (
      <svg {...props}>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20a6 6 0 0 1 12 0" />
        <circle cx="17" cy="9" r="2.5" />
        <path d="M15.5 20a5.5 5.5 0 0 1 5.5-5" />
      </svg>
    );
  }

  if (name === "truck") {
    return (
      <svg {...props}>
        <path d="M3 6h11v10H3z" />
        <path d="M14 10h4l3 3v3h-7" />
        <circle cx="7.5" cy="18" r="1.8" />
        <circle cx="17.5" cy="18" r="1.8" />
      </svg>
    );
  }

  if (name === "star") {
    return (
      <svg {...props}>
        <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6-5.4-2.9-5.4 2.9 1-6-4.4-4.3 6.1-.9L12 3Z" />
      </svg>
    );
  }

  if (name === "inbox") {
    return (
      <svg {...props}>
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    );
  }

  if (name === "mail") {
    return (
      <svg {...props}>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </svg>
    );
  }

  if (name === "cash") {
    return (
      <svg {...props}>
        <rect x="2" y="6" width="20" height="12" rx="2" />
        <circle cx="12" cy="12" r="2.5" />
        <path d="M6 12h.01M18 12h.01" />
      </svg>
    );
  }

  if (name === "settings") {
    return (
      <svg {...props}>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
      </svg>
    );
  }

  return (
    <svg {...props}>
      <path d="M4 20V10M10 20V4M16 20v-7M22 20V7" />
    </svg>
  );
}

function ChevronIcon({ className, isOpen }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
        isOpen ? "rotate-180" : ""
      } ${className || ""}`}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function isMenuActive(item, pathname) {
  if (pathname === item.baseHref || pathname.startsWith(item.baseHref + "/")) {
    return true;
  }
  return Boolean(
    item.subItems?.some(
      (sub) => pathname === sub.href || pathname.startsWith(sub.href + "/")
    )
  );
}

function SidebarBadge({ count }) {
  if (!count) return null;

  return (
    <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-gradient-to-br from-[#ec008c] to-[#db2777] px-1.5 text-[10px] font-bold leading-none text-white shadow-sm">
      {count > 99 ? "99+" : count}
    </span>
  );
}

function badgeFor(item, badges) {
  if (item.href === "/admin/notifications") return badges.notifications;
  if (item.href === "/admin/customer-requests") return badges.requests;
  if (item.baseHref === "/admin/inventory") return badges.lowStock;
  if (item.href === "/admin/subscribed-mails") return badges.subscribers;
  if (item.baseHref === "/admin/customers") return badges.customers;
  return 0;
}

export default function AdminSidebar({ email, storeName = "Storelo" }) {
  const pathname = usePathname();

  // Track which submenus are open
  const [openMenus, setOpenMenus] = useState({});

  // Mobile: sidebar menu open/close
  const [mobileOpen, setMobileOpen] = useState(false);

  // Mobile menu khula ho to background scroll lock
  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

  // Automatically expand the submenu corresponding to current route
  useEffect(() => {
    navItems.forEach((item) => {
      if (item.subItems && isMenuActive(item, pathname)) {
        setOpenMenus((prev) => ({ ...prev, [item.label]: true }));
      }
    });
  }, [pathname]);

  // Subscribed Mail List khulte hi naye subscribers ka badge clear
  useEffect(() => {
    if (!pathname.startsWith("/admin/subscribed-mails")) return;
    localStorage.setItem(SUBSCRIBERS_SEEN_KEY, new Date().toISOString());
    window.dispatchEvent(new Event("storelo:badges-refresh"));
  }, [pathname]);

  const [badges, setBadges] = useState({
    notifications: 0,
    orders: 0,
    requests: 0,
    lowStock: 0,
    subscribers: 0,
    customers: 0,
  });

  useEffect(() => {
    let active = true;

    async function loadBadges() {
      try {
        // Agar mail list kabhi nahi kholi, to sab existing subscribers "naye"
        // hain (badge 0 na rahe). Page kholne par seen = us waqt ka time.
        const subscribersSeenAt =
          localStorage.getItem(SUBSCRIBERS_SEEN_KEY) ||
          "1970-01-01T00:00:00.000Z";

        const [countsRes, notifRes] = await Promise.all([
          fetch(
            `/api/admin/badges?since=${encodeURIComponent(subscribersSeenAt)}`,
            { cache: "no-store" }
          ),
          fetch("/api/notifications", { cache: "no-store" }),
        ]);

        const counts = await countsRes.json().catch(() => ({}));
        const list = await notifRes.json().catch(() => []);

        let readIds = new Set();
        try {
          readIds = new Set(
            JSON.parse(
              localStorage.getItem("storelo_read_notifications") || "[]"
            )
          );
        } catch {}

        const unread = Array.isArray(list)
          ? list.filter((item) => !readIds.has(item.id)).length
          : 0;

        if (active) {
          setBadges({
            // Toggle OFF → badge sidebar se gayab
            notifications:
              counts.showNotifications === false ? 0 : unread,
            orders:
              counts.showOrders === false ? 0 : Number(counts.orders) || 0,
            requests: Number(counts.requests) || 0,
            lowStock: Number(counts.lowStock) || 0,
            // API "subscribedMails" key bhejti hai
            subscribers: Number(counts.subscribedMails) || 0,
            customers: Number(counts.customers) || 0,
          });
        }
      } catch {
        // silent — badge fail ho to page na ruke
      }
    }

    loadBadges();
    const timer = setInterval(loadBadges, 30000);

    window.addEventListener("storelo:badges-refresh", loadBadges);

    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("storelo:badges-refresh", loadBadges);
    };
  }, []);

  function toggleMenu(label) {
    setOpenMenus((prev) => ({
      ...prev,
      [label]: !prev[label],
    }));
  }

  return (
  <aside className="admin-glass-sidebar no-print w-full shrink-0 md:sticky md:top-4 md:my-4 md:ml-4 md:flex md:h-[calc(100vh-2rem)] md:w-64 md:flex-col md:overflow-y-auto md:rounded-[26px]">
      <div className="flex items-start justify-between gap-3 px-5 py-4 md:block md:px-6 md:py-6">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.35em] text-pink-400">
            {storeName}
          </p>
          <h1 className="mt-2 font-playfair text-2xl text-[#831843]">
            Admin Panel
          </h1>
          <p className="mt-1 truncate text-xs text-[#9d6b82]">{email}</p>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((value) => !value)}
          aria-expanded={mobileOpen}
          aria-controls="admin-mobile-nav"
          aria-label={mobileOpen ? "Close admin menu" : "Open admin menu"}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/70 text-[#831843] ring-1 ring-white/70 transition hover:bg-white md:hidden"
        >
          {mobileOpen ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              className="h-5 w-5"
              aria-hidden="true"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          )}
        </button>
      </div>

      <nav
        id="admin-mobile-nav"
        onClick={(event) => {
          if (event.target.closest("a")) setMobileOpen(false);
        }}
        className={`${
          mobileOpen ? "flex" : "hidden"
        } max-h-[calc(100vh-9rem)] flex-col gap-1 overflow-y-auto px-3 pb-4 md:flex md:max-h-none md:overflow-visible`}
      >
        {navItems.map((item) => {
          if (item.type === "section") {
            return (
              <p
                key={item.label}
                className="hidden px-4 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-pink-400 md:block"
              >
                {item.label}
              </p>
            );
          }

          // If this is a page with sub-items (Products, Inventory, Orders, Customers)
          if (item.subItems) {
            const isSectionActive = isMenuActive(item, pathname);
            const isOpen = Boolean(openMenus[item.label]);

            return (
              <div key={item.label} className="flex flex-col shrink-0 md:shrink">
                <div
                  className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition ${
                    isSectionActive
                      ? "admin-glass-active font-semibold text-[#9d174d]"
                      : "text-[#7c4a5e] hover:bg-white/45 hover:text-[#9d174d]"
                  }`}
                >
                  {/* Clicking the main name navigates to the View page & opens the submenu */}
                  <Link
                    href={item.baseHref}
                    onClick={() => {
                      setOpenMenus((prev) => ({ ...prev, [item.label]: true }));
                    }}
                    className="flex flex-1 items-center gap-3"
                  >
                    <NavIcon name={item.icon} />
                    <span>{item.label}</span>
                    <SidebarBadge count={badgeFor(item, badges)} />
                  </Link>

                  {/* Toggle chevron button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleMenu(item.label);
                    }}
                    aria-label={`Toggle ${item.label} submenu`}
                    className="p-1 text-[#9d6b82] transition hover:text-[#9d174d]"
                  >
                    <ChevronIcon isOpen={isOpen} />
                  </button>
                </div>

                {/* Submenu: View & Manage */}
                {isOpen && (
                  <div className="mt-1 flex flex-col space-y-1 pl-9 pr-2 pb-1">
                    {item.subItems.map((sub) => {
                      const isSubActive = pathname === sub.href;

                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          className={`flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs transition ${
                            isSubActive
                              ? "bg-white/60 font-semibold text-[#831843] shadow-sm ring-1 ring-white/80"
                              : "text-[#9d6b82] hover:bg-white/40 hover:text-[#831843]"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isSubActive ? "bg-pink-600" : "bg-pink-300"
                            }`}
                          />
                          <span>{sub.label}</span>
                          {sub.badge && (
                            <SidebarBadge count={badges[sub.badge]} />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          // For standard links without sub-items (Dashboard Overview, Notifications, Settings)
          const active =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition ${
                active
                  ? "admin-glass-active font-semibold text-[#9d174d]"
                  : "text-[#7c4a5e] hover:bg-white/45 hover:text-[#9d174d]"
              }`}
            >
              <NavIcon name={item.icon} />
              <span className="flex-1">{item.label}</span>
              <SidebarBadge count={badgeFor(item, badges)} />
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/60 p-4 md:mt-auto">
        <LogoutButton />
      </div>
    </aside>
  );
}