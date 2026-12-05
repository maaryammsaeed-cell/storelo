# Test Plan — Storelo

This document is the test checklist for the Storelo project. Every case must be marked **Pass** or **Fail**. Any failure must be recorded in the **Bug Log** (Section 14).

The document can be pasted directly into the **Testing** section of the final report.

---

## 1. Purpose

| Layer | Tool | Goal |
|---|---|---|
| Manual functional testing | Browser | Prove every user-facing flow works end to end |
| Unit testing | Vitest | Protect pure logic (price formatting, CSV parsing, status normalization) |
| API testing | Postman / PowerShell | Verify authentication, authorization and response codes |
| Security testing | Browser + DevTools | Confirm no data leaks and no unauthorized access |

**Rule:** test first, fix later. Do not edit code during a test run, otherwise the run becomes inconsistent.

---

## 2. Test environment

| Item | Value |
|---|---|
| Application URL | `http://localhost:3000` |
| Admin panel | `http://localhost:3000/admin` |
| Development server | `npm run dev` |
| Unit tests (watch) | `npm test` |
| Unit tests (single run) | `npm run test:run` |
| Payment test console | `http://localhost:3000/dev/payments` |
| Browser | Chrome (DevTools Console open, F12) |
| Mobile check | DevTools → Device toolbar → 375 px width |
| Admin account | Credentials created by `node scripts/create-admin.mjs` |

**Every case also passes the console check:** no red errors in DevTools Console.

---

## 3. Test data (prepare before starting)

| Data | Quantity | Notes |
|---|---|---|
| Products | 3 | One normal (stock 10), one low stock (2), one out of stock (0) |
| Customer | 1 | Created through signup and email OTP verification |
| Admin | 1 | Created through `scripts/create-admin.mjs` |
| Orders | 3 | One COD, one paid, one cancelled |
| Deliveryman | 1 | Name, phone, vehicle category, image |
| Employee | 1 | Employee with an assigned role |

> When SMTP is not configured, the OTP is printed in the `npm run dev` terminal instead of being emailed. Keep that terminal visible during customer signup tests.

---

## 4. How to record results

| Column | Meaning |
|---|---|
| **Result** | `☐ Pass` if the actual result matches the expected result, otherwise `☐ Fail` |
| **Evidence** | Screenshot for every failed case and for P0 cases |
| **Bug Log** | Required for every failed case |

**Severity rule**

| Level | Meaning |
|---|---|
| High | Money, security, data loss, an order cannot be placed |
| Medium | A feature does not work, a workflow is blocked |
| Low | Cosmetic — spelling, spacing, color |

---

## 5. P0 — Critical test cases

These must pass before the project can be called "working".

| ID | Test case | Steps | Expected result | Result |
|---|---|---|---|---|
| P0-01 | Storefront loads | Open `/` | The product grid renders products read from MongoDB. Images load, banners appear, and there are no errors in the console. | ☐ Pass ☐ Fail |
| P0-02 | Product detail page | Click any product card | The detail page shows the correct title, price, stock quantity and image, plus a working **Add to Cart** button. | ☐ Pass ☐ Fail |
| P0-03 | Cart quantity update | Add a product → open `/cart` → increase quantity to 2 | The line total becomes price × 2 and the order total updates immediately. After a full page reload the quantity and total are unchanged (the cart is persisted). | ☐ Pass ☐ Fail |
| P0-04 | Checkout validation | Add an item → open `/checkout` → leave name, phone, address and city empty → submit | An inline error appears under each required field (full name, email, phone, street address, city). The request is not sent and no new order is created in Admin → Orders. | ☐ Pass ☐ Fail |
| P0-05 | Place a COD order | Fill valid name, email, phone, street address and city → choose **Cash on Delivery** → place the order | A success screen appears with a generated order number. The order appears in Admin → Orders with payment status Pending, and the product stock in Admin → Inventory decreases by the ordered quantity (e.g., 10 → 8). | ☐ Pass ☐ Fail |
| P0-06 | Payment status update | Open `/admin/orders/manage` → Edit the new order → set **Payment Status = Paid** → Save | The success message appears, and Admin → Orders shows the order as Paid. The change survives a page refresh. | ☐ Pass ☐ Fail |
| P0-07 | Admin login with wrong password | Sign out → open `/login` → enter a wrong password | An error message is shown, the session is not created, and the dashboard does not open. | ☐ Pass ☐ Fail |
| P0-08 | Admin login with correct password | Open `/login` → enter valid credentials | The dashboard opens and shows the logged-in admin's name and email in the header. | ☐ Pass ☐ Fail |
| P0-09 | Admin page guard | Sign out → type `/admin` in the address bar | The browser is redirected to `/login`. No admin page content is rendered. | ☐ Pass ☐ Fail |
| P0-10 | Admin API guard | Sign out → open DevTools Console → run `fetch('/api/admin/orders').then(r => r.status)` | The response status is `401` and no order data is returned. | ☐ Pass ☐ Fail |
| P0-11 | Add a product | Open `/admin/products/manage` → fill title, price, category, stock → upload an image → Save | A success message appears. The product is visible in Admin → Products and on the storefront with the same price and stock. | ☐ Pass ☐ Fail |
| P0-12 | Edit a product | Admin → Products → edit the test product → change price and stock → Save | The new price and stock are shown in Admin → Products, in Admin → Inventory and on the storefront after refresh. | ☐ Pass ☐ Fail |
| P0-13 | Order status pipeline | Open `/admin/orders/manage` → Edit an order → change status Processing → Ready for Delivery → On the Way → Delivered, saving after each change | Every change is saved successfully. The order appears under the matching status tab in Admin → Orders and no longer appears under the previous tab. | ☐ Pass ☐ Fail |
| P0-14 | Invoice | Open Admin → Orders → click the invoice icon on an order | The invoice modal opens with the correct order number, customer name, items and total. The Print/Download action produces a document with the same values. | ☐ Pass ☐ Fail |
| P0-15 | Customer signup with OTP | Open `/signup` → enter name, email and password → submit → read the OTP from the dev terminal → enter it on the verify screen | The email is verified, the account is created, and the customer is signed in (or can sign in with the same credentials). The customer appears in Admin → Customers. | ☐ Pass ☐ Fail |
| P0-16 | Customer cancels an order | Sign in as the customer → open `/account/orders` → click **Cancel** → confirm **Yes, Cancel Order** | The order becomes Cancelled for the customer and in Admin → Orders. The product stock returns to its original value in Admin → Inventory (e.g., 8 → 9). A second cancellation attempt is rejected (`409`) and the stock does not increase again. | ☐ Pass ☐ Fail |
| P0-17 | Currency setting | Open `/admin/settings` → change Currency from PKR to USD → Save → open the storefront | Every price on the storefront and in the admin panel uses the new currency symbol or code. Reverting to PKR restores the original formatting. | ☐ Pass ☐ Fail |

---

## 6. P1 — Important modules

### 6.1 Products and bulk operations

| ID | Test case | Steps | Expected result | Result |
|---|---|---|---|---|
| P1-01 | Soft delete product | Admin → Products → delete a product | The product disappears from the product list and the storefront, but existing orders still show its original title and price. The record is only marked as deleted, not removed from the database. | ☐ Pass ☐ Fail |
| P1-02 | Restore product | Restore the deleted product | The product reappears in Admin → Products and on the storefront with its original data. | ☐ Pass ☐ Fail |
| P1-03 | Bulk export | Admin → Products → Bulk Export → download | A CSV file downloads containing all expected columns and one row per product. | ☐ Pass ☐ Fail |
| P1-04 | Bulk import — valid file | Bulk Import → upload a valid CSV → Validate → Import | The preview shows the rows as valid, the import completes, and the products appear in Admin → Products. | ☐ Pass ☐ Fail |
| P1-05 | Bulk import — invalid row | Upload a CSV containing one invalid row (for example a missing price or a local Windows image path) | The invalid row is marked with a clear error and is skipped, while the valid rows are imported. The summary shows correct invalid and created counts. | ☐ Pass ☐ Fail |
| P1-06 | Bulk import — duplicate title | Upload a CSV whose title already exists, with mode **Update the existing product** | The row is reported as an update, not a create. The existing product is updated and no duplicate product is created. | ☐ Pass ☐ Fail |
| P1-07 | Bulk round trip | Export products → import the same file again | All rows are treated as updates, no duplicates are created, and product data is unchanged. | ☐ Pass ☐ Fail |

### 6.2 Inventory

| ID | Test case | Steps | Expected result | Result |
|---|---|---|---|---|
| P1-08 | Stock update | Admin → Inventory → change stock → Save → refresh storefront | The new quantity is shown in the admin panel and on the storefront immediately after refresh. | ☐ Pass ☐ Fail |
| P1-09 | Out-of-stock product | Open the product with stock 0 on the storefront | The product is shown as out of stock and cannot be added to the cart, or the add action is blocked with a clear message. | ☐ Pass ☐ Fail |
| P1-10 | Low-stock indicator | Open Admin → Inventory with a product of stock 2 | The product is flagged as low stock according to the configured threshold. | ☐ Pass ☐ Fail |

### 6.3 Orders

| ID | Test case | Steps | Expected result | Result |
|---|---|---|---|---|
| P1-11 | Status tabs | Open each tab: Pending, Confirmed, Processing, Ready for Delivery, On the Way, Delivered | Each tab lists only orders with that status and the counts match the data. | ☐ Pass ☐ Fail |
| P1-12 | Order search | Type an order number or customer name in the search box | Only matching orders are listed; clearing the search restores the full list. | ☐ Pass ☐ Fail |
| P1-13 | Pagination | Move between pages in the order list | The list changes correctly, the page count is accurate, and no order is duplicated or skipped. | ☐ Pass ☐ Fail |
| P1-14 | Payment status options | Edit an order and set payment status to Paid, Pending or Refunded | The selected value is saved and displayed on the order row after refresh. | ☐ Pass ☐ Fail |
| P1-15 | Invalid status through API | Send a PATCH request with an unsupported status value | The API rejects it with `400`, or normalizes it to a valid status; an invalid value is never stored. | ☐ Pass ☐ Fail |

### 6.4 Customers

| ID | Test case | Steps | Expected result | Result |
|---|---|---|---|---|
| P1-16 | Customer search and filter | Admin → Customers → search by name or email, then filter by status (Active, VIP, Inactive) | The table shows only matching customers and the result count updates accordingly. | ☐ Pass ☐ Fail |
| P1-17 | Edit customer | Open a customer → change name, phone or address → Save | The updated values are shown in the customer list and in the customer's own account after refresh. | ☐ Pass ☐ Fail |

### 6.5 Deliverymen

| ID | Test case | Steps | Expected result | Result |
|---|---|---|---|---|
| P1-18 | Add deliveryman | Admin → Deliverymen → Add Delivery Man → fill name, phone, vehicle category → upload image → Save | The deliveryman appears in the list with the correct details. The deliveryman becomes selectable in the Collect Cash form. | ☐ Pass ☐ Fail |

### 6.6 Collect Cash

| ID | Test case | Steps | Expected result | Result |
|---|---|---|---|---|
| P1-19 | Record a cash collection | Admin → Collect Cash → choose Deliveryman, select the deliveryman, enter amount → Save | The transaction appears in Transaction History with the correct type, deliveryman, amount and date. | ☐ Pass ☐ Fail |
| P1-20 | Delete a cash transaction | Delete a transaction from the history | The row is removed and the history totals are recalculated. | ☐ Pass ☐ Fail |

### 6.7 Employees and roles

| ID | Test case | Steps | Expected result | Result |
|---|---|---|---|---|
| P1-21 | Add employee | Admin → Employees → Add New → fill details and assign a role → Save | The employee appears in the employee list with the assigned role. | ☐ Pass ☐ Fail |
| P1-22 | Edit employee role | Admin → Employee Roles → edit a role → toggle permissions → Save | The permissions are saved and appear correctly when the role is reopened. | ☐ Pass ☐ Fail |

### 6.8 Marketing and customer requests

| ID | Test case | Steps | Expected result | Result |
|---|---|---|---|---|
| P1-23 | Contact request | Submit the contact form on the storefront → open Admin → Customer Requests | The request appears with the submitted name, email and message. | ☐ Pass ☐ Fail |
| P1-24 | Newsletter subscription | Subscribe with an email on the storefront → open Admin → Subscribed Mail List | The email appears in the list. A duplicate subscription does not create a second entry. | ☐ Pass ☐ Fail |
| P1-25 | Banner upload | Admin → Advertisement → Banners → upload a banner → Save → open the homepage | The banner is saved and displayed in the homepage carousel. | ☐ Pass ☐ Fail |
| P1-26 | Exclusive sale showcase | Admin → Exclusive Sale → select up to 6 products and set display order → Save → open the homepage | The selected products appear in the exclusive sale section in the configured order. | ☐ Pass ☐ Fail |

### 6.9 Settings

| ID | Test case | Steps | Expected result | Result |
|---|---|---|---|---|
| P1-27 | Store settings save | Admin → Settings → change store name, footer text or contact details → Save → open the storefront | The saved values are shown on the storefront and remain after a refresh. | ☐ Pass ☐ Fail |
| P1-28 | Notifications | Place a new order or submit a contact request → open Admin → Notifications | A new notification is created with an unread indicator; marking it as read updates the unread count. | ☐ Pass ☐ Fail |

### 6.10 Customer account

| ID | Test case | Steps | Expected result | Result |
|---|---|---|---|---|
| P1-29 | Profile update | Customer → Account → Personal Information → change name or phone → Save | The new values are saved and shown after refresh. | ☐ Pass ☐ Fail |
| P1-30 | Address book | Customer → Account → Addresses → add or edit an address → Save → open checkout | The address is saved and can be selected during checkout. | ☐ Pass ☐ Fail |
| P1-31 | Wishlist | Add a product to the wishlist → open Account → Wishlist → remove it | The product appears in the wishlist and is removed when deleted. | ☐ Pass ☐ Fail |
| P1-32 | Order tracking | Customer → Account → Orders → open tracking for an order | The tracker highlights the current status and shows earlier steps as completed. | ☐ Pass ☐ Fail |
| P1-33 | Forgot password | Sign out → open `/forgot-password` → submit the registered email → follow the reset flow | A reset message is shown, the password can be changed, and the new password works for sign-in. | ☐ Pass ☐ Fail |

---

## 7. P2 — Polish

| ID | Test case | Steps | Expected result | Result |
|---|---|---|---|---|
| P2-01 | Mobile layout | Set DevTools width to 375 px and open storefront, cart, checkout and admin | No horizontal overflow, no overlapping text, and all buttons remain usable. | ☐ Pass ☐ Fail |
| P2-02 | Empty states | Open an empty order list, empty cart and empty wishlist | Each page shows a clear empty-state message instead of a blank area or a crash. | ☐ Pass ☐ Fail |
| P2-03 | Long text | Create a product with a very long title and a customer with a long address | Text wraps or truncates without breaking the card or table layout. | ☐ Pass ☐ Fail |
| P2-04 | Slow network | Throttle the network in DevTools and reload a data page | A loading indicator appears while data is fetched, and the page resolves without an error. | ☐ Pass ☐ Fail |
| P2-05 | Page refresh | Refresh every major page (storefront, product, cart, checkout, account, admin) | Every page loads correctly with no crash or blank screen. | ☐ Pass ☐ Fail |
| P2-06 | Product search | Search for an existing and a non-existing product name | Existing products are listed and a clear "no results" state appears for unknown terms. | ☐ Pass ☐ Fail |
| P2-07 | Shop filters | Apply category filters and sorting on `/shop` | Only matching products are shown and sorting changes the order correctly. | ☐ Pass ☐ Fail |

---

## 8. Security checklist

| ID | Test case | Steps | Expected result | Result |
|---|---|---|---|---|
| S-01 | Admin page without login | Sign out and open any `/admin/...` page | Redirect to `/login`; no admin content is rendered. | ☐ Pass ☐ Fail |
| S-02 | Admin API without cookie | Call an admin API route without a session | `401 Unauthorized`; no data is returned. | ☐ Pass ☐ Fail |
| S-03 | Session after logout | Sign out, then replay an old admin request | The request is rejected; the session is no longer valid. | ☐ Pass ☐ Fail |
| S-04 | Customer cookie on admin API | Sign in as a customer and call an admin API route | `401`; customer and admin sessions are separate and cannot be mixed. | ☐ Pass ☐ Fail |
| S-05 | Password storage | Inspect the admin/customer record in the database | The password is stored as a bcrypt hash, never as plain text. | ☐ Pass ☐ Fail |
| S-06 | Cookie flags | DevTools → Application → Cookies | The auth cookie is `HttpOnly` and is not readable from JavaScript. | ☐ Pass ☐ Fail |
| S-07 | Another customer's order | Sign in as customer A and request customer B's order by ID | Access is denied (`401`/`404`); another customer's data is never returned. | ☐ Pass ☐ Fail |
| S-08 | XSS in product data | Save `<script>alert(1)</script>` as a product title and open the storefront | The text is displayed as plain text; the script does not execute. | ☐ Pass ☐ Fail |

---

## 9. Edge cases

| ID | Situation | Expected result | Result |
|---|---|---|---|
| E-01 | Stock 1, two orders at the same time | Only one order succeeds; the second is rejected and stock never goes below zero. | ☐ Pass ☐ Fail |
| E-02 | Price 0 or negative | A negative price is rejected with a clear error; 0 is either accepted or rejected consistently by both form and API. | ☐ Pass ☐ Fail |
| E-03 | Decimal price (99.99) | The value is stored correctly and displayed with two decimals without crashing. | ☐ Pass ☐ Fail |
| E-04 | Very long title (200+ characters) | The input is truncated or rejected with a clear message; the layout does not break. | ☐ Pass ☐ Fail |
| E-05 | Duplicate customer email | Signup shows a clear "email already registered" error and does not create a second account. | ☐ Pass ☐ Fail |
| E-06 | Cancel the same order twice | The second cancellation returns `409` and stock is not increased a second time. | ☐ Pass ☐ Fail |
| E-07 | Old order with a deleted product | The order detail still opens and shows the original product title and price. | ☐ Pass ☐ Fail |
| E-08 | Invalid currency code in settings | The site does not crash; the price formatter falls back to a safe format. | ☐ Pass ☐ Fail |
| E-09 | Large CSV (500+ rows) | The import completes successfully without timeout or partial data loss. | ☐ Pass ☐ Fail |
| E-10 | Local Windows image path in CSV | The row is rejected with a clear message explaining how to provide a valid image path. | ☐ Pass ☐ Fail |

---

## 10. Unit tests (Vitest)

Setup:

```bash
npm i -D vitest vite-tsconfig-paths
```

Scripts:

```json
"test": "vitest",
"test:run": "vitest run"
```

| ID | File | Expected result | Result |
|---|---|---|---|
| U-01 | `lib/format.js` | `formatPrice(75, "PKR")` returns `PKR 75.00` | ☐ Pass ☐ Fail |
| U-02 | `lib/format.js` | `formatPrice(null, "PKR")` returns `PKR 0.00` | ☐ Pass ☐ Fail |
| U-03 | `lib/format.js` | An invalid currency does not throw; a safe fallback string is returned | ☐ Pass ☐ Fail |
| U-04 | `lib/format.js` | `formatPriceShort` returns a value without decimals | ☐ Pass ☐ Fail |
| U-05 | `lib/productImport.js` | A valid row produces one product with no errors | ☐ Pass ☐ Fail |
| U-06 | `lib/productImport.js` | A missing price produces `"Price is required."` | ☐ Pass ☐ Fail |
| U-07 | `lib/productImport.js` | A negative price produces a validation error | ☐ Pass ☐ Fail |
| U-08 | `lib/productImport.js` | A local Windows image path produces an error | ☐ Pass ☐ Fail |
| U-09 | `lib/productImport.js` | An unknown status produces an error listing allowed values | ☐ Pass ☐ Fail |
| U-10 | `lib/orderStatus.js` | `normalizeOrderStatus("delivered")` returns `Delivered` | ☐ Pass ☐ Fail |
| U-11 | `lib/orderStatus.js` | An unknown status returns the fallback `Processing` | ☐ Pass ☐ Fail |
| U-12 | `lib/csv.js` | Values containing commas and quotes are parsed correctly; empty rows are skipped | ☐ Pass ☐ Fail |

After the run, take a screenshot of the green `npm run test:run` output for the report.

---

## 11. API tests (Postman / PowerShell)

| ID | Request | Expected result | Result |
|---|---|---|---|
| A-01 | `GET /api/admin/orders` without a cookie | `401 Unauthorized` | ☐ Pass ☐ Fail |
| A-02 | `POST /api/auth/login` with valid credentials | `200` and a `Set-Cookie` header | ☐ Pass ☐ Fail |
| A-03 | `POST /api/auth/login` with a wrong password | `401` and no cookie | ☐ Pass ☐ Fail |
| A-04 | `POST /api/admin/products` with valid data | `201` and the created product in the response | ☐ Pass ☐ Fail |
| A-05 | `PATCH /api/admin/orders/[id]` with a valid status | `200` and the updated order | ☐ Pass ☐ Fail |
| A-06 | `PATCH /api/admin/orders/[id]` with an invalid status | `400`, or a normalized valid status is stored | ☐ Pass ☐ Fail |
| A-07 | `DELETE /api/admin/products/[id]` | `200` and the product is soft-deleted (not physically removed) | ☐ Pass ☐ Fail |
| A-08 | `POST /api/admin/products/bulk-import` with malformed CSV | `400` with a readable error message | ☐ Pass ☐ Fail |

PowerShell example:

```powershell
$s = New-Object Microsoft.PowerShell.Commands.WebRequestSession
Invoke-RestMethod -Uri http://localhost:3000/api/auth/login -Method Post `
  -Body (@{email="admin@storelo.com";password="Admin123"} | ConvertTo-Json) `
  -ContentType "application/json" -WebSession $s
Invoke-RestMethod -Uri http://localhost:3000/api/admin/orders -WebSession $s
```

---

## 12. Out of scope

The following are intentionally not covered by automated or scripted tests:

| Area | Reason |
|---|---|
| Static pages (About Us, FAQs, Privacy Policy, Return Policy, Blogs, Store Locator) | Content-only; checked manually |
| Real SMTP email delivery | OTP is printed to the terminal in development |
| Real payment gateway | Only the mock payment lifecycle is available |
| Cross-browser testing | Only Chrome was tested |
| Load and performance testing | Dataset is small; not required for the internship scope |
| Accessibility and SEO audit | Separate discipline; not part of this test plan |

---

## 13. Regression checklist (10 minutes before the demo)

- [ ] `npm run lint` passes with no errors
- [ ] `npm run build` completes successfully
- [ ] Storefront and admin panel both load
- [ ] Login and logout work
- [ ] A new order can be placed and appears in the admin panel
- [ ] Order status can be changed and the invoice PDF opens
- [ ] Dashboard charts display data
- [ ] Mobile layout is usable
- [ ] DevTools Console shows no red errors
- [ ] Test data is present (products, orders, customers)

---

## 14. Bug log

| ID | Date | Module | Steps to reproduce | Expected | Actual | Severity | Status | Screenshot |
|---|---|---|---|---|---|---|---|---|
| B-01 | | | | | | High / Medium / Low | Open / Fixed | |
| B-02 | | | | | | | | |
| B-03 | | | | | | | | |

---

## 15. Mapping to the final report

| Report section | Source in this document |
|---|---|
| Testing approach | Sections 1 and 2 (2–3 lines) |
| Test cases table | Sections 5 and 6 (all passed cases plus 2 failed examples) |
| Security testing | Section 8 |
| Edge cases | Section 9 |
| Unit test results | Section 10 plus screenshot |
| Bugs found and fixed | Section 14 (2–3 real bugs) |
| Known limitations | Section 12 |

---

## 16. Sign-off

| Field | Value |
|---|---|
| Tester | Maryam Saeed |
| Date | |
| Total test cases | |
| Passed | |
| Failed | |
| Fixed after testing | |
| Signature | |
