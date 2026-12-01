<div align="center">
  <img src="docs/banner.svg" alt="Storelo — fashion commerce platform" width="100%" />
</div>

<div align="center">

# Storelo

**A production-style fashion e-commerce platform — storefront, customer accounts, payments, and a complete admin suite.**

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![MongoDB](https://img.shields.io/badge/MongoDB-9-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com)
[![JWT](https://img.shields.io/badge/Auth-JWT_httpOnly-6D28D9?logo=jsonwebtokens&logoColor=white)](#security)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](#contributing)

[Overview](#overview) · [Features](#features) · [Tech Stack](#tech-stack) · [Architecture](#architecture) · [Getting Started](#getting-started)

</div>

---

## Overview

**Storelo** is an end-to-end fashion commerce application built with the **Next.js 16 App Router**. It covers the complete customer journey — discovery, product pages, cart, stock-reserved checkout, payment lifecycle, and post-purchase account management — and pairs it with an operations dashboard that runs the entire store without touching code.

Storefront content is database-driven: banners, editorial split sections, services, currency, and footer copy are all managed from **Admin → Settings**. The product catalogue supports bulk CSV workflows, soft deletes, backorders, preorders, and a curated homepage showcase.

| Area | What's inside |
|---|---|
| 🛍️ **Storefront** | Editorial landing page, shop filters, search, product detail, cart, checkout, payments |
| 👤 **Customer portal** | Email OTP verification, profile, addresses, orders, wishlist, password reset |
| 🧑‍💼 **Admin panel** | 11 modules covering catalogue, inventory, orders, customers, staff, marketing, and settings |
| ⚙️ **Engineering** | Server Components, route handlers, JWT cookies, stock reservations, webhook idempotency, CSV round-trip |

---

## Features

### 🛍️ Storefront
- **Editorial landing page** — banner carousel, New In rail, 3D Exclusive Sale showcase, split campaign sections, services, and footer
- **Shop & search** — category filters, product search, and responsive product grids
- **Product detail** — stock awareness, backorder/preorder states, sale pricing
- **Cart** — quantity controls, live totals, persistent cart state
- **Checkout** — server-side validation and temporary stock reservation before payment
- **Payment lifecycle** — create → webhook → success / fail / cancel / pending, with a development console at `/dev/payments`
- **Fully responsive** — custom cream-and-burgundy design system built with Tailwind CSS v4

### 👤 Customer accounts
- Signup with **email OTP verification** (Nodemailer + SMTP)
- Sign in / sign out using a dedicated customer JWT cookie
- Forgot password and reset flow
- Profile editing, saved addresses, order history, order cancellation, and wishlist
- Order confirmation emails

### 🧑‍💼 Admin panel — 11 modules

| Module | Highlights |
|---|---|
| **Dashboard** | Revenue, orders, customers, top products, and charts |
| **Products** | Create, edit, image upload, soft delete and restore |
| **Bulk Import / Export** | CSV round-trip, row validation, upsert or skip mode, local image import |
| **Inventory** | Stock overview, low-stock thresholds, backorder controls |
| **Orders** | Full status pipeline, search, filters, pagination, status updates |
| **Customers** | Search, filter, edit customer records |
| **Deliverymen** | Add and list delivery profiles |
| **Employee Roles** | Permission sets for staff access |
| **Exclusive Sale** | Curate up to 6 products for the homepage showcase, with display order |
| **Advertisement** | Manage the homepage banner carousel |
| **Settings** | Store identity, currency, banners, splits, services, footer, stock rules, notifications |

**Order pipeline:** `Pending → Confirmed → Processing → Ready for Delivery → On the Way → Delivered`

### ⚙️ Engineering highlights
- **Server Components** read MongoDB through repositories; **client components** use authenticated route handlers
- **Two isolated auth realms** — separate admin and customer JWT secrets, both stored in `httpOnly` cookies
- **Passwords** hashed with bcrypt; OTPs protected with a server-side pepper
- **Stock reservations** with expiry and automatic release, preventing overselling during checkout
- **Idempotent payment webhooks** — duplicate events are safely ignored
- **Soft deletes** keep historical order references intact, with one-click restore
- **CSV import/export** preserves the exact column contract so files round-trip cleanly
- **Single currency helper** so one setting updates every price in the app

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 16 (App Router, Server Components, Route Handlers) |
| **UI** | React 19, Tailwind CSS v4, Framer Motion, Lucide icons |
| **Database** | MongoDB with Mongoose 9 |
| **Auth** | `jose` JWT + bcryptjs, `httpOnly` cookies |
| **Email** | Nodemailer (SMTP) with HTML templates |
| **Charts** | Recharts |
| **Documents** | jsPDF + jspdf-autotable |
| **Tooling** | ESLint 9, TypeScript migration scripts (`tsx`) |

---

## Architecture

```mermaid
flowchart LR
    subgraph Client
        A[Storefront]
        B[Customer Account]
        C[Admin Dashboard]
    end

    A & B & C --> D[Next.js App Router<br/>Server Components + Route Handlers]
    D --> E[Mongoose ODM]
    E --> F[(MongoDB)]
    D --> G[SMTP / Nodemailer]
    D --> H[Payment Webhook<br/>+ Dev Gateway]
```

**Request flow**

1. Server Components (`app/page.js`, product pages) read MongoDB directly through `lib/repo/*`.
2. Client interactions call route handlers under `app/api/*`, which verify the relevant JWT cookie.
3. Admin routes are additionally guarded by `app/admin/layout.js` (page level) and per-route auth checks (API level).
4. Checkout reserves stock, creates a payment record, and applies webhook events idempotently.

---

## Project Structure

```
storelo/
├── app/
│   ├── page.js                  # landing page (server component)
│   ├── shop/  search/           # catalogue browsing
│   ├── products/[id]/           # product detail
│   ├── cart/  checkout/         # purchase flow
│   ├── account/                 # profile, orders, addresses, wishlist
│   ├── signin/ signup/          # customer auth
│   ├── verify-email/ forgot-password/
│   ├── admin/                   # 11-module operations dashboard
│   │   ├── products/            # manage + bulk import/export
│   │   ├── inventory/ orders/ customers/
│   │   ├── deliverymen/ employee-roles/
│   │   ├── advertising/ exclusive-sale/
│   │   └── notifications/ settings/
│   └── api/                     # auth, account, admin, cart, checkout,
│                                # payments, settings, exclusive-sale
├── components/
│   ├── NewHero.jsx  NewInSection.jsx  ExclusiveSale.jsx
│   ├── ProductSection.jsx  SplitSection.jsx
│   ├── admin/AdminSidebar.jsx
│   └── account/  auth/  search/
├── lib/
│   ├── models/                  # Mongoose schemas
│   ├── repo/                    # data-access layer
│   ├── auth.js  payments.js  reserve.js
│   ├── mailer.js  settings.js  format.js
│   └── productImport.js
├── scripts/                     # admin seed, migration, data repair
├── public/uploads/              # product and banner images
└── docs/
```

---

## Getting Started

### Prerequisites
- **Node.js 20+**
- **MongoDB** — local instance or MongoDB Atlas
- **SMTP credentials** (optional in development; OTP codes are logged to the console when SMTP is not configured)

### 1. Clone and install

```bash
git clone https://github.com/maaryammsaeed-cell/storelo.git
cd storelo
npm install
```

### 2. Configure environment

Create `.env.local` in the project root:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_admin_jwt_secret
CUSTOMER_JWT_SECRET=your_customer_jwt_secret
OTP_PEPPER=your_otp_pepper

# Optional — needed for verification and order emails
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
MAIL_FROM="Storelo <your_email@gmail.com>"
```

> `.env.local` is git-ignored — secrets are never committed.

### 3. Create an admin account

```bash
node scripts/create-admin.mjs
```

The script seeds an admin into MongoDB. Review the credentials at the top of the script and change them before running in any shared environment.

### 4. Run the app

```bash
npm run dev
```

| URL | Description |
|---|---|
| `http://localhost:3000` | Storefront |
| `http://localhost:3000/admin` | Admin dashboard |
| `http://localhost:3000/login` | Admin login |
| `http://localhost:3000/dev/payments` | Payment test console (development only) |

---

## Environment Variables

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | ✅ | MongoDB connection string |
| `JWT_SECRET` | ✅ | Signs admin session tokens |
| `CUSTOMER_JWT_SECRET` | ✅ | Signs customer session tokens |
| `OTP_PEPPER` | ✅ | Adds a server-side secret to email OTP hashes |
| `SMTP_HOST` | — | Mail server host |
| `SMTP_PORT` | — | Mail server port (`465` SSL / `587` STARTTLS) |
| `SMTP_USER` | — | SMTP username |
| `SMTP_PASS` | — | SMTP password or app password |
| `MAIL_FROM` | — | Sender name and address |

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Run the production build |
| `npm run lint` | Run ESLint |
| `node scripts/create-admin.mjs` | Seed an admin account |
| `npm run migrate` | Migrate legacy JSON data into MongoDB |
| `npm run migrate:dry` | Preview the migration without writing |
| `npm run verify:db` | Verify migrated data |
| `npm run reconcile:customers` | Reconcile customer references |
| `npm run fix:order-times` | Repair order timestamps |

---

## Quality & Conventions

- `npm run lint` passes with no errors
- Next.js 16 conventions: async `params`, route-handler context, server-first data fetching
- Page-level and API-level authorization on every admin surface
- Soft deletes preserve order history; stock changes are reservation-aware
- All user-facing messages are written in professional English
- Currency formatting funnels through one helper (`lib/format.js`)

---

## Roadmap

- [ ] Integrate a live payment provider (Stripe / local gateway)
- [ ] Ship order-tracking notifications
- [ ] Add product reviews and ratings
- [ ] Introduce automated tests (Vitest + Playwright)
- [ ] Add role-based UI gating on top of employee permissions

---

## Contributing

Contributions, issues, and feature suggestions are welcome.

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "feat: add your feature"`
4. Push and open a Pull Request

Please keep PRs focused and run `npm run lint` before submitting.

---

## Author

**Maaryam Saeed**

[![GitHub](https://img.shields.io/badge/GitHub-maaryammsaeed--cell-181717?logo=github&logoColor=white)](https://github.com/maaryammsaeed-cell)

If Storelo helped or inspired you, consider giving the repository a ⭐ — it genuinely helps.
