# Storelo — Easy Testing Guide (Cheatsheet)

> `docs/TEST-PLAN.md` ke **har case** ka sabse tez tareeqa.
> Rule: **pehle test, baad me fix** — test ke doran code na badlein.
> Har case ka result foran `TEST-PLAN.md` me `☐ Pass / ☐ Fail` par tick karein.

---

## 0. 5-minute setup (ek dafa)

| # | Kaam | Command / Step |
|---|---|---|
| 1 | MongoDB chalu ho | `Get-Process mongod` (nahi chale to MongoDB service start karein) |
| 2 | Dev server | `npm run dev` |
| 3 | Admin account | `node scripts/create-admin.mjs` → `admin@storelo.com` / `Admin123` |
| 4 | Browser | Chrome **normal** window = admin, **Incognito** = customer |
| 5 | DevTools | `F12` → Console + Network (**Preserve log** on) + Application → Cookies |
| 6 | Result file | `docs/TEST-PLAN.md` ki copy khol kar IDs ke saamne Pass/Fail likhein |

**Har case ke 2 lazmi checks** (sirf 2 second):

1. Page refresh ke baad bhi value same hai? (persistence)
2. DevTools Console me koi **red error** nahi? (agar hai → Fail + screenshot)

---

## 1. Sirf 3 tools — poora test plan inhi se hota hai

| Kya prove karna hai | Tool | 10-second method |
|---|---|---|
| UI kaam karta hai | Chrome | Click → value dekho → **F5** → value phir dekho |
| API / status code | PowerShell | Neeche wala `Hit` function |
| Database me kya save hua | Compass / mongosh | Collection kholo → document dekho |

### PowerShell helper (copy-paste once per window)

```powershell
$base = "http://localhost:3000"

function Hit {
  param($Method, $Path, $Cookie, $Body)
  $a = @("-s", "-w", "`nHTTP %{http_code}", "-X", $Method, "--max-time", "20")
  if ($Cookie) { $a += @("-H", "Cookie: $Cookie") }
  if ($Body) {
    $f = "$env:TEMP\storelo-body.json"
    ($Body | ConvertTo-Json) | Set-Content -Encoding ascii $f
    $a += @("-H", "Content-Type: application/json", "--data-binary", "@$f")
  }
  $a += "$base$Path"
  & curl.exe @a
}

# misaal:
Hit GET "/api/admin/orders"                       # 401
Hit GET "/api/admin/orders" "admin_token=..."     # 200
```

> PowerShell 5.1 me `Invoke-WebRequest -Headers @{Cookie=...}` ne manual cookie nahi bheja (test kiya) — is liye upar `curl.exe` use kiya gaya hai.

### POST / PATCH ke liye (JSON body)

```powershell
$token = "<admin_token>"   # DevTools > Application > Cookies se

function Send {
  param($Method, $Path, $Json)
  $f = "$env:TEMP\storelo-body.json"
  $Json | Set-Content -Encoding ascii $f
  & curl.exe -s -w "`nHTTP %{http_code}`n" -X $Method `
    -H "Content-Type: application/json" -H "Cookie: admin_token=$token" `
    --data-binary "@$f" "$base$Path"
}

# misaal:
Send PATCH "/api/admin/orders/<ID>" '{"status":"banana"}'
```

### Automated security run (recommended)

Dev server chalta ho to:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/security-check.ps1
```

Ye khud S-01, S-02, A-02, A-03, S-06 check karta hai aur S-03 replay test bhi.
Customer token de kar S-04 bhi:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/security-check.ps1 -CustomerToken "<customer_token value>"
```

Script kuch **create/delete nahi** karta — sirf login/logout aur GET karta hai.

---

## 2. 90-minute testing route (is tarteeb se karein)

| Run | Time | Kya | IDs |
|---|---|---|---|
| A | 10 min | Setup + security script + DB check | S-01…S-08, A-01…A-03 |
| B | 20 min | Storefront → cart → checkout | P0-01…P0-05 |
| C | 20 min | Admin orders, products, invoice | P0-06…P0-14 |
| D | 10 min | Customer account + cancel | P0-15, P0-16, P1-29…P1-33 |
| E | 15 min | Baqi admin modules | P1-01…P1-28, P0-17 |
| F | 10 min | Edge cases | E-01…E-10 |
| G | 5 min | Mobile + refresh + build | P2-01…P2-07, Section 13 |

**Screenshot sirf 2 jagah lazmi:** har **Fail** case, aur har **P0 Pass** case (report ke liye).

---

## 3. P0 — Critical (17 cases)

| ID | Sabse tez steps | Pass criteria |
|---|---|---|
| P0-01 | `/` kholo. | Product grid + images + banner; console clean. |
| P0-02 | Kisi product card par click. | Title, price, stock, image sahi; **Add to Cart** kaam kare. |
| P0-03 | Add → `/cart` → `+` se qty 2 → **F5**. | Line total = price × 2; reload ke baad bhi same. |
| P0-04 | **Pehle customer sign-in** → `/checkout` → sab fields khali chhor kar submit. | Har field ke neeche error; Network me koi `POST /api/checkout` na jaye. |
| P0-05 | Valid name/phone/address/city → **Cash on Delivery** → Place Order. | Success + order number; Admin → Orders me Pending; Inventory stock itna kam. |
| P0-06 | `/admin/orders/manage` → order edit → Payment Status **Paid** → Save → F5. | List + edit form me Paid; refresh ke baad bhi Paid. |
| P0-07 | Logout → `/login` → galat password. | Error message; dashboard nahi khulta. |
| P0-08 | `/login` → sahi password. | Dashboard + header me admin ka naam/email. |
| P0-09 | Logout → address bar me `/admin`. | `/login` par redirect (307); admin content nahi. |
| P0-10 | DevTools Console: `fetch('/api/admin/orders').then(r=>r.status).then(console.log)` | `401` print ho. |
| P0-11 | `/admin/products/manage` → title, price, category, stock, image → Save. | Admin + storefront dono par naya product. |
| P0-12 | Products → edit → price aur stock badlo → Save. | Admin, Inventory, storefront — teeno jagah nayi value. |
| P0-13 | Order edit: `Processing` → `Ready for Delivery` → `Shipped (On the Way)` → `Delivered`, har change ke baad Save. | Order matching tab me chala jaye; purane tab se ghayab. |
| P0-14 | Admin → Orders → invoice icon. | Modal me order #, customer, items, total sahi; Print/Download PDF me bhi same. |
| P0-15 | `/signup` → name/email/password → OTP (Gmail inbox **ya** dev terminal) → verify. | Account ban jaye; Admin → Customers me nazar aaye. |
| P0-16 | Customer `/account/orders` → Cancel → confirm. | Order Cancelled (admin me bhi); stock wapas +1; dobara cancel → 409. |
| P0-17 | `/admin/settings` → Currency `USD` → Save → storefront kholo. | Har price `$` / USD me; wapas `PKR` karne par purana format. |

### P0-16 ka "dobara cancel = 409" kaise dikhayein (button ghayab hota hai)

```powershell
# customer_token DevTools > Application > Cookies se lein
$c = "customer_token=<TOKEN>"
Hit POST "/api/account/orders/<ORDER_ID>/cancel" $c   # pehli dafa 200
Hit POST "/api/account/orders/<ORDER_ID>/cancel" $c   # dobara 409
```

---

## 4. P1 — Important modules (33 cases)

### 4.1 Products (P1-01…P1-07)

| ID | Sabse tez steps | Pass criteria |
|---|---|---|
| P1-01 | `/admin/products` → delete ek product → storefront + list check. | List/storefront se ghayab; purane order me title/price **abhi bhi** (snapshot). |
| P1-02 | Deleted product → Restore. | Product wapas, original data ke saath. |
| P1-03 | `/admin/products/bulk-export` → download. | CSV me saare columns + har product ki 1 row. |
| P1-04 | `/admin/products/bulk-import` → template download → 1 valid row → Validate → Import. | Preview valid; import ke baad product list me. |
| P1-05 | Wahi file me 1 row ka price khali ya image `C:\...` → Validate. | Sirf wo row error; baqi import; counts sahi. |
| P1-06 | Maujooda title wali CSV + mode **Update existing** → Import. | Row "update" bole; duplicate product na bane. |
| P1-07 | Export file ko dobara import karein. | Sab rows update; koi duplicate nahi. |

### 4.2 Inventory (P1-08…P1-10)

| ID | Steps | Pass |
|---|---|---|
| P1-08 | `/admin/inventory` → stock badlo → Save → storefront F5. | Dono jagah nayi stock. |
| P1-09 | Stock 0 wala product storefront par kholo. | "Out of stock"; add to cart block + clear message. |
| P1-10 | Stock 2 wala product `/admin/inventory` me. | Low-stock indicator. |

### 4.3 Orders (P1-11…P1-15)

| ID | Steps | Pass |
|---|---|---|
| P1-11 | `/admin/orders/pending`, `/processing`, `/ready-for-delivery`, `/on-the-way`, `/delivered` kholo. | Har tab sirf apne status; counts match. |
| P1-12 | Orders page search box me order # / customer name. | Sirf matching rows; clear karne par poora list. |
| P1-13 | Pagination next/prev. | Koi order repeat/skip nahi. |
| P1-14 | Order edit → Paid / Pending / Refunded → Save → F5. | Value save + row par dikhe. |
| P1-15 | Neeche `Send` se invalid status bhejein. | `400`, ya valid status me normalize; invalid **store na ho**. |

```powershell
$token = "<admin_token>"
$f = "$env:TEMP\body.json"
'{"status":"banana"}' | Set-Content -Encoding ascii $f
curl.exe -s -w "`nHTTP %{http_code}`n" -X PATCH -H "Content-Type: application/json" `
  -H "Cookie: admin_token=$token" --data-binary "@$f" `
  "$base/api/admin/orders/<ORDER_ID>"
```

### 4.4 Customers / Deliverymen / Cash (P1-16…P1-20)

| ID | Steps | Pass |
|---|---|---|
| P1-16 | `/admin/customers` → search + status filter. | Sirf matching; count update. |
| P1-17 | Customer edit → name/phone/address → Save → customer account F5. | Dono jagah nayi value. |
| P1-18 | `/admin/deliverymen/add` → details + image → Save. | List me; Collect Cash form me selectable. |
| P1-19 | `/admin/collect-cash` → deliveryman + amount → Save. | Transaction History me sahi type/amount/date. |
| P1-20 | History se transaction delete. | Row gayab; totals recalculate. |

### 4.5 Employees / Marketing / Settings (P1-21…P1-28)

| ID | Steps | Pass |
|---|---|---|
| P1-21 | `/admin/employees/add` → details + role → Save. | List me role ke saath. |
| P1-22 | `/admin/employee-roles` → edit → permissions toggle → Save → dobara kholo. | Permissions save + wapas dikhein. |
| P1-23 | Storefront `/contact-us` form submit → `/admin/customer-requests`. | Request sahi name/email/message ke saath. |
| P1-24 | Footer newsletter me email → `/admin/subscribed-mails`. | Email list me; dobara wahi email → duplicate entry nahi. |
| P1-25 | `/admin/advertising/banners` → upload → Save → homepage. | Banner carousel me. |
| P1-26 | `/admin/exclusive-sale` → 6 products + order → Save → homepage. | Sahi order me exclusive section. |
| P1-27 | `/admin/settings` → store name/footer/contact badlo → Save → storefront F5. | Nayi values + refresh ke baad bhi. |
| P1-28 | Naya order ya contact request → `/admin/notifications`. | Unread indicator; mark read se count kam. |

### 4.6 Customer account (P1-29…P1-33)

| ID | Steps | Pass |
|---|---|---|
| P1-29 | `/account/profile` → name/phone badlo → Save → F5. | Save + refresh ke baad bhi. |
| P1-30 | `/account/addresses` → add/edit → Save → checkout me select. | Address checkout me available. |
| P1-31 | Product wishlist me add → `/account/wishlist` → remove. | Add/remove dono kaam. |
| P1-32 | `/account/orders` → order tracking kholo. | Current step highlight; purane steps complete. |
| P1-33 | Logout → `/forgot-password` → registered email → code → naya password → signin. | Reset message; naya password chalta hai. |

---

## 5. P2 — Polish (7 cases)

| ID | Sabse tez steps | Pass |
|---|---|---|
| P2-01 | DevTools → device toolbar → **375 px** → `/`, `/cart`, `/checkout`, `/admin`. | Horizontal scroll nahi; text overlap nahi; buttons usable. |
| P2-02 | Khali order list, khali cart, khali wishlist kholo. | Clear empty-state message; blank/crash nahi. |
| P2-03 | Bohat lamba product title + lamba address banao. | Wrap/truncate ho; layout na toote. |
| P2-04 | DevTools → Network → **Slow 3G** → data page reload. | Loading indicator; phir data aa jaye. |
| P2-05 | Har major page F5: `/`, product, `/cart`, `/checkout`, `/account`, `/admin`. | Sab load; blank screen nahi. |
| P2-06 | `/shop` search: maujooda naam + random naam. | Matching results; random par "no results". |
| P2-07 | `/shop` par category filter + sorting. | Sirf matching; sorting order sahi. |

---

## 6. Security (S-01…S-08) — exact steps

| ID | Easy method | Expected |
|---|---|---|
| **S-01** | Incognito me `/admin` kholo. | `/login` redirect; admin content nahi. **Script: PASS** |
| **S-02** | `Hit GET "/api/admin/orders"` (bina cookie). | `401`, koi data nahi. **Script: PASS** |
| **S-03** | Security script chalao. Ye login → logout → **wahi purana token** dobara bhejta hai. | `401` chahiye. **Abhi 200 aata hai → FAIL** (neeche note). |
| **S-04** | Customer sign-in → DevTools Application → `customer_token` copy → `scripts/security-check.ps1 -CustomerToken "<value>"`. | Admin API par `401` dono tarah. |
| **S-05** | Compass: `storelo` → `admins` / `customers` → `passwordHash`. | `$2b$12$...`; plain password kahin nahi. |
| **S-06** | DevTools → Application → Cookies → `admin_token`. | `HttpOnly` ✓; Console me `document.cookie` se token na mile. |
| **S-07** | Customer A login; Customer B ka order ID Compass se lo; phir: `Hit POST "/api/account/orders/<B_ID>/cancel" "customer_token=<A_TOKEN>"`. | `404 NOT_FOUND`; B ka data nahi. |
| **S-08** | Admin me product title `<script>alert(1)</script>` → storefront par kholo. | Alert **nahi**; text plain dikhe. Test ke baad product delete. |

### S-05 ek command me

```powershell
mongosh "mongodb://127.0.0.1:27017/storelo" --quiet --eval "db.admins.findOne({email:'admin@storelo.com'},{passwordHash:1})"
mongosh "mongodb://127.0.0.1:27017/storelo" --quiet --eval "db.customers.findOne({},{email:1,passwordHash:1})"
```

### S-03 — pehle se pata chalne wala bug (isko report me likhein)

`app/api/auth/logout/route.js` sirf **browser cookie delete** karta hai. JWT 7 din valid rehta hai, is liye purana token replay karne par **200** aata hai (script ne verify kiya).

- **Report me:** Bug Log me `High` severity ke saath likhein, ya "Known limitation" me rakhein.
- **Fix ka tareeqa (agar time ho):** customer wala pattern follow karein — `Admin` model me `tokenVersion`, JWT me daalein, har admin request par DB se compare karein, logout par `tokenVersion++`. Ye 12 admin routes ko touch karega, is liye pehle report/limitation likhna zyada safe hai.

---

## 7. Edge cases (E-01…E-10) — kaise simulate karein

| ID | Sabse tez tareeqa | Expected |
|---|---|---|
| **E-01** | Product stock `1` karein. 2 Incognito windows, **2 alag customers**, dono last item add → bilkul saath checkout. | Sirf 1 order; doosre ko "Only 1 unit…" `409`; stock `0`, kabhi `-1` nahi. |
| **E-02** | `/admin/products/manage` → price `-5` → Save. | Inline "Price must be 0 or greater." (Form pass). **API note:** direct `POST` par `500` aata hai — clear `400` nahi. Bug log karein. |
| **E-03** | Price `99.99` wala product banao. | Har jagah `99.99` (2 decimals); crash nahi. |
| **E-04** | 200+ characters ka title. | Truncate/wrap; card/table na toote. |
| **E-05** | Maujooda email se `/signup`. | "Email already registered"; naya account na bane. |
| **E-06** | P0-16 ke baad wahi order dobara cancel. | `409`; stock dobara na barhe. |
| **E-07** | Jis product ka order hai use soft-delete karein → order detail kholo. | Purana title/price **abhi bhi** dikhe (order snapshot). |
| **E-08** | Settings UI me currency **dropdown** hai, is liye API se bhejein: `Send PATCH "/api/settings" '{"currency":"INVALID"}'` → storefront kholo. | Crash nahi; `INV 75.00` jaisa fallback. Baad me UI se `PKR` wapas. |
| **E-09** | 500-row CSV generate → bulk import. | Timeout nahi; saari rows import. |
| **E-10** | CSV image cell: `C:\Users\AD Computer\Desktop\img.jpg`. | Row error: local path import nahi hota; valid path/URL bataye. |

### E-09 — 500-row CSV 10 second me

```powershell
$rows = @("title,category,price,stock,status")
1..500 | ForEach-Object { $rows += "Test Product $_,General,10.00,5,active" }
$rows -join "`r`n" | Set-Content -Encoding utf8 "$env:USERPROFILE\Desktop\test-500.csv"
```

### E-01 ka asaan version (agar 2 customers na hon)

Ek hi customer, 2 tabs, stock 1 → dono tabs me checkout ek saath click karein. Ek success, doosre par out-of-stock error. DB me stock check karein (`0`, negative nahi).

---

## 8. API tests (A-01…A-08)

| ID | Request | Expected | Sabse asaan |
|---|---|---|---|
| A-01 | `GET /api/admin/orders` bina cookie | `401` | Script / `Hit` |
| A-02 | `POST /api/auth/login` sahi | `200` + `Set-Cookie` | Script |
| A-03 | `POST /api/auth/login` galat | `401` | Script |
| A-04 | `POST /api/admin/products` valid | `201` + product | `Send POST` (neeche) |
| A-05 | `PATCH /api/admin/orders/<id>` valid status | `200` + updated | `Send PATCH` |
| A-06 | Wahi, invalid status | `400` ya normalize | `Send PATCH {"status":"banana"}` |
| A-07 | `DELETE /api/admin/products/<id>` | `200` + soft delete | `Send DELETE` |
| A-08 | `POST /api/admin/products/bulk-import` khali/kharab CSV | `400` + readable error | `Send POST '{"csv":""}'` |

```powershell
# $base, $token aur Send upar Section 1 me define hain

Send POST  "/api/admin/products" '{"title":"API Test Tee","price":10,"stock":2}'
Send PATCH "/api/admin/orders/<ORDER_ID>" '{"status":"banana"}'
Send POST  "/api/admin/products/bulk-import" '{"csv":""}'
```

A-04 ka product test ke baad delete kar dein; A-05/A-06 ke liye **test order** use karein aur status wapas `Processing` kar dein.

---

## 9. Unit tests (Section 10) — abhi setup nahi hai

Filhal `package.json` me `vitest` aur `test` script **nahi** hai, aur koi test file bhi nahi. Is liye `npm test` / `npm run test:run` chalega hi nahi.

**10-minute setup:**

```powershell
npm i -D vitest
```

`package.json` ke `scripts` me add karein:

```json
"test": "vitest",
"test:run": "vitest run"
```

Phir `tests/lib.test.js` banayein (misaal):

```js
import { describe, it, expect } from "vitest";
import { formatPrice } from "../lib/format";
import { normalizeOrderStatus } from "../lib/orderStatus";
import { parseCsv } from "../lib/csv";
import { parseProductImport } from "../lib/productImport";

describe("formatPrice", () => {
  it("formats PKR", () => expect(formatPrice(75, "PKR")).toBe("PKR 75.00"));
  it("handles null", () => expect(formatPrice(null, "PKR")).toBe("PKR 0.00"));
  it("does not throw on bad currency", () => expect(() => formatPrice(5, "INVALID")).not.toThrow());
});

describe("orderStatus", () => {
  it("normalizes lowercase", () => expect(normalizeOrderStatus("delivered")).toBe("Delivered"));
  it("falls back", () => expect(normalizeOrderStatus("nonsense")).toBe("Processing"));
});

describe("csv", () => {
  it("parses quotes and commas", () => {
    expect(parseCsv('a,"b,c",d')).toEqual([["a", "b,c", "d"]]);
  });
});

describe("productImport", () => {
  it("rejects a missing price", () => {
    const r = parseProductImport("title,price\nTest,");
    expect(r.rows[0].errors).toContain("Price is required.");
  });
});
```

```powershell
npm run test:run
```

Green output ka screenshot le kar report me lagayein. Test cases U-01…U-12 ko isi file me add karte jayein.

---

## 10. 10-minute regression (demo se pehle)

- [ ] `npm run lint`
- [ ] `npm run build`
- [ ] Storefront + admin dono load
- [ ] Login / logout
- [ ] Naya COD order → admin me nazar aaye
- [ ] Order status change + invoice PDF
- [ ] Dashboard charts
- [ ] Mobile 375 px
- [ ] Console clean
- [ ] Test data maujood (products, orders, customer)

**Quick commands:**

```powershell
npm run lint
npm run build
powershell -ExecutionPolicy Bypass -File scripts/security-check.ps1
```

---

## 11. Code vs Test-Plan — ye cheezein pehle se jaan lein

| # | Baat | Asar |
|---|---|---|
| 1 | **Checkout ke liye customer sign-in zaroori hai** (`/api/checkout` bina login `401`). | P0-04 / P0-05 se **pehle** customer sign-in karein, warna form bharne ke baad "Please sign in" aayega. |
| 2 | **S-03 API replay fail hota hai** — logout sirf cookie delete karta hai, JWT 7 din valid. | Test plan ka expected `401` code se match nahi karta → **Fail** likhein aur Bug Log / Known Limitation me explain karein. |
| 3 | **Unit tests install nahi hain.** | Section 10 tab tak run nahi hoga jab tak `npm i -D vitest` + test file na ho. |
| 4 | **Sab data MongoDB me hai** (JSON files nahi). | S-05, E-07 etc. Compass/mongosh se check karein: DB `storelo`. |
| 5 | **SMTP configured hai**, is liye OTP asal Gmail inbox me jata hai. | Terminal fallback tabhi jab email fail ho. Dono jagah dekhein. |
| 6 | Status label `Shipped` hai, UI me **"Shipped (On the Way)"**. | P0-13 me "On the Way" ka matlab `Shipped` hi hai. |
| 7 | Admin paths plan se thode alag: Advertisement → `/admin/advertising/banners`, Customer Requests → `/admin/customer-requests`. | Seedha URL kholna sabse tez. |
| 8 | Invalid currency `INVALID` → `INV` (3 chars) ban kar fallback format. | E-08 pass; crash nahi. |

---

## 12. Bug Log — ready template

| ID | Date | Module | Steps to reproduce | Expected | Actual | Severity | Status |
|---|---|---|---|---|---|---|---|
| B-01 | | Auth / logout | Login → copy cookie → logout → replay | 401 | 200 (JWT valid 7 days) | High | Open |
| B-02 | | Products API | `POST /api/admin/products` price `-5` | 400 clear error | 500 Server error | Medium | Open |
| B-03 | | | | | | | |

> B-01 aur B-02 is repo ke code se **verify** kiye gaye hain — inhe report me likh sakte hain.
> Fix karna ho to pehle screenshot + steps save karein, phir code change karein.
