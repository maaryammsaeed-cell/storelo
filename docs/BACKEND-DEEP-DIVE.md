# Storelo Backend — Deep Dive (Project + Interview)

> **Ye doc kis liye hai?** Har concept ka **kya / kyun / kahan** — aur interview mein usko kaise bolna hai.
> Har section ke saath asli file reference hai, taake aap code khol kar match kar sakein.
> Padhne ka tareeqa: pehle section ka "1-line idea" parhein, phir code, phir "Interview line".

---

## 0. 30-second mental model

```
Browser
  │  fetch / form
  ▼
proxy.js ................ page-level guard (redirect)
  ▼
app/api/**/route.js ..... HTTP layer: auth, validation, status codes
  ▼
lib/<service>.js ........ business rules (reserve, payments, otp, stock state)
  ▼
lib/repo/*.js ........... data access + DTO (Mongo queries yahin)
  ▼
lib/models/*.js ......... schema, validators, indexes
  ▼
MongoDB ................. documents, transactions, unique/TTL indexes
```

**Rule:** Route = HTTP, Service = rules, Repo = query, Model = shape.
Ek line mein: *"Request upar se neeche jati hai, response DTO ban kar wapas aata hai."*

---

## 1. Layered Repository Pattern

| Layer | Files | Zimmedari | Ghalat kaam jo yahan nahi hona chahiye |
|---|---|---|---|
| Edge / Proxy | `proxy.js` | Page redirect, cookie presence | DB query |
| Route Handler | `app/api/**/route.js` | Method, auth, input validation, status code | Complex business logic |
| Domain Service | `lib/reserve.js`, `lib/payments.js`, `lib/otp.js`, `lib/stock.js`, `lib/product.js` | Rules, state machine, transactions | `NextResponse` banana |
| Repository | `lib/repo/*.js` | Mongo query, `lean()`, DTO | HTTP status |
| Model | `lib/models/*.js` | Schema, enum, default, index | Business decision |
| Infra | `lib/mongodb.js`, `lib/auth.js`, `lib/customerAuth.js` | Connection cache, JWT, bcrypt, cookie | Product logic |

**Kyun?**
1. **Reuse** — `getProduct()` 5 jagah use hota hai, query ek jagah.
2. **Consistency** — soft-delete filter (`deletedAt: null`) ek hi repo mein, har route mein bhoolne ka risk nahi.
3. **Testability** — repo ko mock karo, service test karo.
4. **Swap** — kal Postgres par jana ho to sirf repo badalta hai.

**Trade-off:** zyada files, thoda indirection. Chhote project mein over-engineering lag sakta hai — isliye `checkout/route.js` mein transaction direct route mein hai (pragmatic orchestration).

**Interview line:**
> "Maine route handlers ko sirf HTTP concerns tak rakha — auth, validation, status codes. Business rules `lib/` services mein hain, aur saara Mongo access `lib/repo/` mein. Isse soft-delete filter aur DTO mapping ek jagah centralize ho gaye."

---

## 2. REST API Design

### Resource URLs
```
GET    /api/products                 list
GET    /api/products/:id             single
POST   /api/cart                     add item
PATCH  /api/cart                     update quantity
DELETE /api/cart?productId=...       remove
POST   /api/checkout                 place order
POST   /api/checkout/reserve         hold stock
POST   /api/payments/webhook         gateway callback
POST   /api/admin/products/:id/restore
```
- Noun plural, verb HTTP method se.
- Nested sirf jab child parent ke bina exist na kare (`/orders/:id/cancel`).
- Query params filter ke liye: `?category=shoes&search=...`.

### Status codes jo project mein use huye

| Code | Kab | Example |
|---|---|---|
| 200 | Read / idempotent replay | existing order wapas |
| 201 | Naya resource bana | order, payment |
| 400 | Input galat | `INVALID_BODY`, `CHECKOUT_KEY_MISSING` |
| 401 | Login nahi | `AUTH_REQUIRED` |
| 403 | Login hai par allowed nahi | `EMAIL_NOT_VERIFIED` |
| 404 | Resource nahi mila | invalid product id |
| 409 | Business conflict | `STOCK_LIMIT`, `RESERVATION_MISMATCH`, `PRODUCT_IN_USE` |
| 423 | Account locked | 5 galat password |
| 429 | Rate limit | OTP resend |
| 500 | Unexpected server error | bug |
| 502 | Upstream fail | email provider |

**Error envelope** (har route mein same shape):
```json
{ "error": "STOCK_LIMIT", "message": "Only 2 units...", "available": 2 }
```
- `error` = machine-readable code (client switch kare).
- `message` = human-readable (UI dikhaye).
- extra fields = context (`available`, `retryAfter`, `redirectTo`).

**Interview line:**
> "Expected failures ke liye 409 use kiya — stock limit, reservation mismatch. 500 sirf unexpected bugs ke liye. Har error mein stable `error` code aur user-facing `message` alag rakha."

---

## 3. Mongoose Schema + Indexing

### Schema as contract
`lib/models/Product.js`
```js
price: { type: Number, required: true, min: 0 },
status: { type: String, enum: [...], default: "active" },
deletedAt: { type: Date, default: null },
```
- `enum` galat status ko DB tak nahi aane deta.
- `min` negative price rokta hai.
- `timestamps: true` (`base.js`) se `createdAt/updatedAt` free.
- Sub-documents mein `_id: false` — warna har item ka useless `_id` ban jata hai.

### `select: false` — security by default
`Customer.passwordHash` par `select: false`. Normally query mein hash **nahi** aata. Sirf signin/reset mein:
```js
Customer.findOne({ email }).select("+passwordHash")
```
**Interview line:** "Password hash ko default projection se hide kiya, taake koi naya route galti se hash leak na kare."

### `lean()` — read performance
Mongoose normally document hydrate karta hai (getters, setters, save method). Read-only path par `.lean()` plain JS object deta hai — kam memory, tez.
Project mein repo layer har read par `.lean()` use karta hai.

### Indexes — har ek ka maksad

`Product.js`
```js
productSchema.index({ deletedAt: 1, category: 1, createdAt: -1 });
productSchema.index({ title: "text", description: "text" });
productSchema.index({ legacyId: 1 }, { unique: true, sparse: true });
```
| Index | Query jo fast hoti hai | Kyun |
|---|---|---|
| `{deletedAt, category, createdAt}` | active products by category, newest first | Equality → Equality → Sort (ESR rule) |
| text index | `$text: { $search }` | Ek collection mein sirf **ek** text index allowed |
| `legacyId` unique sparse | migration lookup | Sparse = missing field par index entry nahi, unique conflict nahi |

`Order.js`
```js
orderSchema.index({ checkoutKey: 1 }, { unique: true });   // idempotency
orderSchema.index({ orderNumber: 1 }, { unique: true });
orderSchema.index({ customerId: 1, createdAt: -1 });        // history
orderSchema.index({ status: 1, createdAt: -1 });            // admin filter
```
`Otp.js`
```js
otpSchema.index({ identifier: 1, purpose: 1 }, { unique: true });
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL
```
`Cart.js`
```js
cartSchema.index({ updatedAt: 1 }, { expireAfterSeconds: 60*60*24*30 }); // 30 din
cartSchema.index({ "reservation.expiresAt": 1 }); // sweeper query
```

**Index trade-off:** har index write par update hota hai + RAM leta hai. Isliye sirf woh indexes jo actual query shape match karte hain. Interview mein `explain("executionStats")` ka zikr karein — `IXSCAN` vs `COLLSCAN`.

**Interview line:**
> "Compound index ESR order mein banaya — equality pehle, sort last. Text search ke liye text index, aur idempotency ke liye `checkoutKey` par unique index — yeh sirf performance nahi, correctness ka hissa hai."

---

## 4. Auth — JWT + Cookie + bcrypt

### JWT
`lib/auth.js` (admin), `lib/customerAuth.js` (customer)
```js
new SignJWT({ role: "customer", tokenVersion })
  .setProtectedHeader({ alg: "HS256" })
  .setSubject(String(customer._id))   // sub = kaun
  .setIssuedAt()
  .setExpirationTime("30d")
  .sign(secret)
```
- **HS256** = symmetric, same secret sign + verify. Simple, single service ke liye theek.
- **`sub`** = subject = user id. Isi se DB lookup hota hai.
- **Stateless** — server session store nahi rakhta.

### Cookie flags
```js
response.cookies.set("customer_token", token, {
  httpOnly: true,                              // JS padh nahi sakta (XSS se token theft kam)
  secure: NODE_ENV === "production",           // sirf HTTPS
  sameSite: "lax",                             // cross-site POST par nahi bhejta (CSRF kam)
  path: "/",
  maxAge: 30 * 24 * 60 * 60,
});
```
**Kyun localStorage nahi?** localStorage JS se readable hai — XSS hua to token chori. httpOnly cookie JS ke liye invisible hai.

**CSRF ka residual risk:** `sameSite=lax` cross-site POST block karta hai, lekin top-level GET navigation par cookie jati hai. Isliye state-changing endpoints POST/PATCH/DELETE hain. Production mein CSRF token ya `sameSite=strict` aur better.

### Revocation — `tokenVersion`
JWT stateless hai, isliye logout-everywhere mushkil. Solution:
```js
// token mein version
tokenVersion: Number(customer.tokenVersion) || 0

// har request par DB check
if (Number(payload.tokenVersion) !== Number(customer.tokenVersion)) return null;

// password reset par bump
customer.tokenVersion = (customer.tokenVersion || 0) + 1;
```
Purana token valid signature rakhta hai, par version mismatch → reject.

**Trade-off:** `getCustomerSession()` har request par DB hit karta hai — JWT ka "stateless" fayda kam ho jata hai. Ye security vs performance ka conscious trade hai. Admin token mein ye check nahi hai → admin token 7 din tak revoke nahi ho sakta (improvement).

### bcrypt
```js
bcrypt.hash(plain, 12);          // cost factor 12
bcrypt.compare(plain, hash);     // salt hash ke andar embedded
```
- **Salt** per-password random hota hai, hash ke andar store hota hai — same password ke do hash alag.
- **Cost 12** = 2^12 rounds. Jitna zyada, utna slow brute-force — aur login bhi slow. 10–12 typical.
- **72-byte limit** — bcrypt 72 bytes ke baad truncate karta hai. Isliye `passwordProblem()` mein `Buffer.byteLength > 72` check hai. (Interview mein ye detail bolna impress karta hai.)
- **Timing attack** — user na mile to bhi dummy hash compare:
```js
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);
if (!customer) { await verifyPassword(password, DUMMY_HASH); ... }
```
Warna "email exist karta hai" timing se pata chal jata.
- **Account lockout** — 5 fail → 15 min lock (`failedLoginAttempts`, `lockedUntil`).

### Do guard, do style
| Kahan | File | Response |
|---|---|---|
| Page | `proxy.js` (Next 16 proxy = middleware) | `redirect("/signin")` |
| API | `app/api/admin/**/route.js` | `401 JSON` |

**Interview line:**
> "JWT httpOnly cookie mein rakha, localStorage mein nahi — XSS se token reading block. Customer token mein `tokenVersion` rakha taake password reset par saare purane sessions invalid ho jayein; cost yeh hai ke har request par ek DB lookup hota hai."

---

## 5. OTP — HMAC + Pepper + Rate Limit

### Flow
```
signup ──► PendingSignup (hash) + OTP issue ──► email
                    │
verify-email ──► verifyOtp ──► Customer.create ──► JWT cookie
```
Password plaintext kabhi store nahi hota — `PendingSignup` mein bhi `passwordHash` jata hai.

### Code generation + storage
`lib/otp.js`
```js
crypto.randomInt(0, 1_000_000).padStart(6, "0")   // CSPRNG, Math.random nahi

hashCode(code) = HMAC-SHA256(pepper, code)
```
**Kyun HMAC, bcrypt nahi?**
- OTP 6 digit = sirf 1 million possibilities. DB leak + no secret = seconds mein brute force.
- HMAC mein **pepper** (server-side secret) hai — attacker ke paas DB hai par pepper nahi, to hash compare nahi kar sakta.
- bcrypt yahan overkill: OTP 5 minute live hai, slow hashing ka fayda nahi, aur latency barhti hai.

**Pepper vs salt:** salt hash ke saath store hota hai (per-value), pepper code/env mein rehta hai (global secret, DB mein nahi).

### Timing-safe compare
```js
crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(stored))
```
Normal `===` pehle mismatch par return karta hai — timing se guess ho sakta hai. `timingSafeEqual` constant time.

### Rate limiting (3 layers)
| Layer | Value | Kahan |
|---|---|---|
| Resend cooldown | 60 sec | `canSendOtp` |
| Hourly cap | 3 per hour | `sendCount` + `windowStart` |
| Wrong attempts | 5 max | `attempts` |

```js
if (now - lastSent < RESEND_MS) return { ok:false, retryAfter };
if (inWindow && sendCount >= 3) return { ok:false, retryAfter };
```
`retryAfter` client ko 429 ke saath jata hai.

### TTL + single-use
```js
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // Mongo cleanup
```
Lekin TTL background thread ~60 sec mein chalta hai — exact nahi. Isliye app bhi check karta hai:
```js
if (doc.expiresAt.getTime() < Date.now()) { delete; return OTP_EXPIRED; }
```
Sahi code par `deleteOne` — **single use**, replay nahi.

### Enumeration protection
`forgot-password` hamesha generic jawab deta hai:
> "If an account exists for this email, a reset code has been sent."

Customer na ho, rate limit ho, email fail ho — user ko farq nahi pata. Isse attacker email list nahi bana sakta.

### Interview line
> "OTP ko HMAC-SHA256 se hash kiya with a server-side pepper, kyunki 6-digit code low entropy hai — bcrypt yahan overkill hota. Verify timing-safe compare se, 5 attempts limit, 60-second resend cooldown, 3 per hour cap, 5-minute TTL, aur success par delete — single use."

---

## 6. Transactions — `session.withTransaction`

`app/api/checkout/route.js`
```js
const session = await mongoose.startSession();
try {
  await session.withTransaction(async () => {
    // sab reads/writes .session(session) ke saath
    const order = await Order.findOne(...).session(session);
    const held  = await holdItem(id, qty, session);
    await Order.create([...], { session });
    await Cart.updateOne(..., { session });
  });
} finally {
  await session.endSession();
}
```

### Kyun zaroori hai
Ek checkout mein **5 documents** touch hote hain:
1. `Counter` (order number)
2. `Product` (stock decrement)
3. `Order` (create)
4. `Payment` (create)
5. `Cart` (items remove)

Beech mein crash → aadha order, stock kam, payment bina order. Transaction sab-or-nothing deta hai.

### Rules
- Har operation mein `.session(session)` — bhoolne par wo operation transaction ke bahar chala jayega (silent bug).
- `throw` = abort. Isliye `fail()` helper error throw karta hai.
- `withTransaction` transient errors (write conflict, network) par **khud retry** karta hai.
- **Replica set required.** Standalone Mongo par error: "Transaction numbers are only allowed on a replica set member or mongos". Code usko detect kar ke `REPLICA_SET_REQUIRED` return karta hai.

### Counter bhi transaction ke andar
```js
const counter = await Counter.findOneAndUpdate(
  { _id: "order" },
  { $inc: { seq: 1 } },
  { upsert: true, returnDocument: "after", session }
);
```
`$inc` atomic hai, isliye do parallel checkouts ko same number nahi milta. Transaction abort hua to increment bhi rollback — gap nahi.

### Interview line
> "Checkout multi-document hai, isliye `withTransaction` use kiya. Har query session-bound hai. Agar koi step fail hota hai to stock decrement bhi rollback ho jata hai — warna customer ka stock kat kar order na banta."

---

## 7. Atomic Stock Hold — overselling ka ilaaj

### Bura tareeqa (race condition)
```js
const p = await Product.findById(id);
if (p.stock >= qty) {
  p.stock -= qty;        // do requests ne same stock padha
  await p.save();        // dono ne likh diya → oversell
}
```

### Project ka tareeqa
`lib/stock.js`
```js
Product.findOneAndUpdate(
  { _id: productId, deletedAt: null, stock: { $gte: quantity } },
  { $inc: { stock: -quantity } },
  { returnDocument: "after", session }
)
```
Filter aur update **ek atomic operation** hai (single document). Do concurrent requests:
- Pehla: stock 5 → 3, success.
- Doosra: filter `stock >= 3` check karta hai updated value par → fail, `null` return.

Caller `null` par `STOCK_LIMIT` 409 deta hai.

**Important:** MongoDB single-document operations atomic hain — isliye `$inc` + conditional filter kaafi hai. Transaction **multi-document** consistency ke liye hai, is atomic guard ke alternative nahi.

### Rollback
`reserveCart` mein agar 3rd item fail ho:
```js
for (const item of held) await releaseItem(item.productId, item.quantity);
```
Adhoori hold wapas. (Transaction na hone ki wajah se manual compensation.)

### Interview line
> "Stock hold `findOneAndUpdate` se kiya — filter mein `stock >= quantity`, update mein `$inc: -quantity`. Ye single-document atomic hai, isliye do parallel buyers last item nahi khareed sakte. Multi-item reservation mein failure par manually release karke compensate karta hoon."

---

## 8. Idempotency — double order / double payment rokna

### Problem
User "Place Order" do baar click kare, ya network retry ho jaye → do orders, double stock.

### Solution
Client ek `checkoutKey` (UUID) generate karta hai. Server:
```js
orderSchema.index({ checkoutKey: 1 }, { unique: true });
```

Teen cases:

**A. Replay (same key, baad mein)**
```js
const existing = await Order.findOne({ checkoutKey }).session(session).lean();
if (existing) { payload = toDTO(existing); isExisting = true; return; }
```
200 + wahi order. Naya order nahi.

**B. Race (dono ne ek saath check kiya, dono ko "nahi mila")**
Dono insert try karte hain. Unique index ek ko `E11000` deta hai:
```js
if (error?.code === 11000) {
  const existing = await Order.findOne({ checkoutKey }).lean();
  return NextResponse.json(toDTO(existing), { status: 200 });
}
```
**Yahan transaction ka jaadu:** loser ne stock bhi kam kiya tha, par transaction abort hui → stock wapas. Agar transaction na hota to loser ka stock leak ho jata.

**C. Naya** → 201.

### Kyun client-generated key?
Server-generated key replay detect nahi kar sakta (har request nayi key laayega). Client same operation ke liye same key bhejta hai.

### Interview line
> "Idempotency client ke `checkoutKey` aur us par unique index se aayi. Replay par purana order 200 mein wapas, race par E11000 catch kar ke winner ka order return. Transaction ki wajah se losing request ka stock decrement rollback ho jata hai — warna stock leak hota."

---

## 9. Reservation TTL + Sweeper

### Do alag holds
| Hold | Kahan | Kitni der | Kaun release karta hai |
|---|---|---|---|
| Cart reservation | `Cart.reservation` | 5 min | sweeper + lazy |
| Payment hold | `Payment.expiresAt` | 30 min | expiry job + lazy |

### Flow
```
POST /api/checkout/reserve
  → reserveCart()
      → purani reservation release
      → har item par holdItem (atomic)
      → Cart.reservation = { expiresAt: now+5min, items:[{productId, quantity, held}] }
```
Agar beech mein fail → `held[]` se rollback.

### Release ke 3 raste
1. **Sweeper** — `instrumentation.js` har 5 sec `releaseExpiredReservations()`.
2. **Lazy** — checkout/reserve route shuru mein call karta hai.
3. **Explicit** — buy-now ya cancel par `cancelCartReservation()`.

### Kyun TTL index nahi?
TTL index document delete karta hai — par humein **side effect** chahiye: stock wapas barhana. TTL index side effect nahi chala sakta. Isliye application-level sweeper.

`Cart` par TTL index sirf **30 din purane cart** delete karne ke liye hai (cookie bhi 30 din).

### Multi-instance risk (honest)
Har Node instance apna sweeper chalata hai. Do instances same expired cart utha kar **double release** kar sakte hain. Behtar: atomic claim —
```js
Cart.findOneAndDelete({ _id, "reservation.expiresAt": { $lt: now } })
```
jo reservation ko atomically "claim" kare, phir release kare. Ya distributed lock (Redis).

### Interview line
> "Reservation 5 minute ka hai. Release ke liye TTL index use nahi kiya kyunki stock wapas karna side effect hai — TTL index sirf document delete karta hai. Isliye instrumentation mein 5-second sweeper, plus checkout par lazy cleanup. Multi-instance par duplicate sweep ka risk hai; production mein atomic claim ya Redis lock lagana chahiye."

---

## 10. Payment Webhook + State Machine

### Webhook security
`app/api/payments/webhook/route.js`
```js
const rawBody = await request.text();               // parse se PEHLE
const signature = headers.get("x-payment-signature");
expected = HMAC-SHA256(secret, rawBody)
timingSafeEqual(expected, signature)
```
**Kyun raw body?** Agar pehle `JSON.parse` karke `JSON.stringify` karo, whitespace/key order badal sakta hai → signature mismatch. Raw bytes par verify karo.

### Event dedupe
```js
paymentSchema.index({ "events.id": 1 });
if (payment.events.some(e => e.id === event.id)) return { duplicate: true };
```
Gateway same event dobara bhej sakta hai (at-least-once delivery). Event id se dedupe.

### Teen status fields — teen alag axes
| Field | Meaning | Values |
|---|---|---|
| `payment.status` | gateway ka paisa | pending, paid, failed, cancelled, expired, needs_refund |
| `order.paymentStatus` | customer ko dikhne wala payment | Pending, Paid, Failed, Cancelled, Expired, Refunded |
| `order.status` | fulfilment | Pending Payment, Processing, Shipped, Delivered, Cancelled |
| `order.stockState` | stock ka haal | null, held, committed, released, restocked |

**Kyun alag?** Paisa aa gaya par stock nahi mila → `payment.status = needs_refund`, `order.paymentStatus = Paid`, `stockState` unchanged. Ek hi status field se ye express nahi hota.

### Transitions (`applyPaymentEvent`)
```
pending ──succeeded──► paid            (stock held → committed)
pending ──failed─────► failed          (held → released)
pending ──cancelled──► cancelled       (held → released)
pending ──expired────► expired         (held → released)
pending ──pending────► pending         (hold continue)
succeeded + stock released/restocked ──► re-hold
      re-hold fail ──► needs_refund (order Paid)
```

**Late success** — payment 30 min baad success hua, stock already release ho chuka:
```js
if (stockState === "released" || "restocked") {
  // dobara hold karo
  // fail ho to needs_refund + order Paid
}
```
Yeh real duniya ka scenario hai: gateway slow, user ne dobara try kiya, phir pehla success aa gaya.

### Expiry job
`releaseExpiredPayments()` — pending + `expiresAt < now` → stock release, order Cancelled, payment expired, event log.

### Interview line
> "Webhook raw body par HMAC verify karta hai, timing-safe. Event id se duplicate rokta hoon — gateway at-least-once deliver karta hai. Payment state machine mein late success handle kiya: agar stock release ho chuka tha to dobara hold, fail ho to `needs_refund`. Order, payment aur stock ke status alag rakhe kyunki paisa aur inventory independent fail ho sakte hain."

---

## 11. Soft Delete

```js
deletedAt: { type: Date, default: null }
```
- Delete = `deletedAt = new Date()`, document rehta hai.
- Har read: `{ deletedAt: null }`.
- Restore: `deletedAt = null`, `status = "inactive"` (safety — wapas active na ho jaye).

### Delete se pehle 2 guards
`app/api/admin/products/[id]/route.js`
1. **Order mein use?** `Order.countDocuments({ "items.productId": id })` → 409 `PRODUCT_IN_USE`.
2. **Stock bacha?** `stock > 0` → 409 `STOCK_REMAINING`.

**Kyun?** Order history invoice hai — product delete ho gaya to order ka reference toota. Isliye "inactive/discontinued" suggest karte hain.

### Trade-offs
- **Fayda:** audit, recovery, referential integrity, order history.
- **Nuksan:** har query filter yaad rakhna; unique index par partial filter chahiye (`{ deletedAt: null }`); storage barhta hai.
- **Index:** `{ deletedAt: 1, category: 1, createdAt: -1 }` — filter + sort dono cover.

### Interview line
> "Hard delete nahi kiya kyunki order history aur audit preserve karni thi. `deletedAt` timestamp rakha, har read filter karta hai, restore endpoint hai. Delete se pehle check karta hoon ke product kisi order mein use nahi hua aur stock zero hai."

---

## 12. DTO Serialization

### Problem
Raw Mongoose document bhejna = `_id`, `__v`, `passwordHash`, internal fields leak + client DB shape se couple.

### `lib/repo/serialize.js`
```js
export function toDTO(doc) {
  if (!doc) return null;
  const { _id, ...rest } = doc;
  delete rest.__v;
  return { id: String(_id), ...rest };
}
```
`lean()` doc → UI-friendly `id` string.

### `baseOptions` (`lib/models/base.js`)
```js
toJSON: {
  virtuals: true,
  versionKey: false,
  transform(_doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    return ret;
  },
}
```
`res.json(doc)` par bhi `_id` → `id`, `__v` gayab.

### Whitelist — `publicCustomer`
```js
return { id, name, email, phone, address, status, emailVerified, joinedDate };
```
Sirf allowed fields. `passwordHash`, `tokenVersion`, `failedLoginAttempts`, `lockedUntil` kabhi nahi.

### Settings
`stripMongoFields` — `_id`, `__v`, `createdAt`, `updatedAt`, `key` hata deta hai. Kyun? Server Component se Client Component mein **ObjectId serializable nahi** hota. Date serializable hai, ObjectId nahi.

### Interview line
> "Raw Mongoose doc kabhi return nahi karta. Repo `toDTO` se `_id` ko `id` banata hai aur `__v` hatata hai; user-facing responses whitelist se bante hain taake password hash ya lockout fields leak na hon. Server-to-client serialization mein ObjectId problem hoti hai, isliye settings se Mongo fields strip karta hoon."

---

## 13. Background Sweeper Job

`instrumentation.js`
```js
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;     // edge par setInterval nahi
  if (globalThis.__storeloReserveSweeper) return;        // double start guard

  const { releaseExpiredReservations } = await import("@/lib/reserve");
  globalThis.__storeloReserveSweeper = setInterval(() => {
    releaseExpiredReservations().catch(err => console.error(...));
  }, 5000);
}
```

**Kyun instrumentation?** Next.js server start hote hi ek baar chalta hai — kisi request ka intezar nahi. Isliye expired holds bina traffic ke release hoti hain.

**Guards:**
- `NEXT_RUNTIME === "nodejs"` — Edge runtime mein timers/DB nahi.
- `globalThis` flag — dev HMR par module dobara load ho, duplicate interval na bane.
- Dynamic import — build time par DB connect na ho.

**Serverless caveat:** Vercel par function freeze ho jata hai, interval guarantee nahi. Wahan **Vercel Cron** ya external scheduler (`/api/payments/expire` jaisa endpoint) chahiye. Long-running Node server par interval theek hai.

**Alternatives:** BullMQ + Redis delayed jobs, MongoDB change streams, cloud scheduler.

### Interview line
> "Sweeper `instrumentation.js` ke `register()` mein hai — server boot par ek baar. Node runtime check aur global flag se duplicate interval roka. Serverless par ye reliable nahi, isliye production mein cron endpoint recommend karunga."

---

## 14. Failure Scenario Playbook (interview gold)

| Scenario | Kya hota hai | Kaunsa mechanism |
|---|---|---|
| Do users last item ek saath buy karein | Ek success, doosra 409 `STOCK_LIMIT` | atomic `findOneAndUpdate` |
| Checkout double click | Ek order, doosra 200 same order | `checkoutKey` unique + E11000 |
| Server crash checkout ke beech | Kuch bhi partial commit nahi | `withTransaction` |
| Payment webhook dobara aaye | `duplicate: true`, koi change nahi | `events.id` check |
| Payment 30 min baad success | Re-hold, fail par `needs_refund` | late-success branch |
| User checkout chhor de | 5 min baad stock wapas | reservation TTL + sweeper |
| OTP 10 baar galat | 5 attempts par lock | `attempts >= 5` |
| OTP spam | 429 + `retryAfter` | 60s + 3/hour |
| Purana JWT password reset ke baad | Reject | `tokenVersion` mismatch |
| Email enumerate karna | Same generic response | forgot-password |
| Product delete jo order mein hai | 409 `PRODUCT_IN_USE` | pre-delete guard |
| Webhook fake | 401 `INVALID_SIGNATURE` | HMAC + timingSafeEqual |

---

## 15. Honest Improvements (interview mein maturity dikhata hai)

1. **Sweeper multi-instance** — atomic claim (`findOneAndDelete` with expiry filter) ya Redis lock.
2. **Payment expiry sweeper mein nahi** — abhi checkout ya manual endpoint par depend karta hai; cron mein add karein.
3. **OTP attempts race** — `doc.save()` read-modify-write hai; `$inc` atomic use karein.
4. **Rate limit per email, per IP nahi** — attacker email rotate kar sakta hai; IP + device fingerprint add karein.
5. **Admin token revoke nahi hota** — `tokenVersion` admin par bhi lagayein.
6. **CSRF** — `sameSite=lax` kaafi nahi; double-submit token ya `strict`.
7. **Payment webhook event store** — abhi events payment ke andar array hain; alag `WebhookEvent` collection with unique `eventId` zyada scalable.
8. **Reservation release transaction mein nahi** — multi-item release beech mein fail ho sakta hai; idempotent release design karein.
9. **`ordersCount`/`totalSpent` drift** — derived fields; nightly reconcile job ya order se compute karein.
10. **Search** — `$text` theek hai, par typo/ranking ke liye Atlas Search ya Elasticsearch.

---

## 16. 2-Minute Project Pitch (bolne ke liye)

> "Storelo ek e-commerce backend hai Next.js Route Handlers aur MongoDB par. Layered architecture hai — route handlers sirf HTTP, `lib/` mein domain services, `lib/repo/` mein data access, `lib/models/` mein schema.
>
> Auth JWT + httpOnly cookie se hai; passwords bcrypt cost 12; customer token mein `tokenVersion` hai taake password reset par purane sessions mar jayein. Signup OTP-based hai — HMAC-SHA256 with pepper, 5-minute TTL, 5 attempts, 60-second resend cooldown aur 3-per-hour cap.
>
> Checkout multi-document hai, isliye MongoDB transaction use kiya — order, payment, stock, counter aur cart ek saath commit hote hain. Stock `findOneAndUpdate` se atomically hold hota hai — filter mein `stock >= quantity`, update mein `$inc`, isliye overselling nahi hoti.
>
> Double order rokne ke liye client `checkoutKey` aur unique index hai; race par E11000 catch karke winner ka order return karta hoon. Cart reservation 5 minute ki hai, instrumentation sweeper har 5 second expired holds release karta hai.
>
> Payment mock gateway ke saath state machine hai — webhook HMAC verify, event-id dedupe, late success par re-hold, stock na mile to `needs_refund`. Product delete soft hai — `deletedAt`, order history preserve, restore endpoint.
>
> Har response DTO se jata hai — `_id` → `id`, `__v` strip, password hash kabhi leak nahi."

---

## 17. Rapid-fire Q&A

**Q: Transaction ke baad bhi atomic stock hold kyun?**
A: Transaction multi-document consistency deta hai, par stock ka `check` aur `decrement` ek hi document par hone chahiye — warna do transactions dono `stock >= qty` dekh kar oversell kar sakti hain. `findOneAndUpdate` single-document atomicity deta hai; transaction us ke upar cross-document guarantee.

**Q: `withTransaction` retry kaise karta hai?**
A: Driver transient errors (write conflict, network) par callback dobara chalata hai. Isliye callback **idempotent** hona chahiye — humari reads/writes session-bound hain, isliye safe.

**Q: Idempotency key kitni der rakhein?**
A: Kam se kam retry window se zyada — 24 ghante typical. Order ke saath hi reh sakti hai; cleanup TTL ya archival.

**Q: OTP bcrypt se kyun nahi?**
A: 6-digit low entropy + 5-min TTL. bcrypt slow hai, latency barhata hai, aur pepper jaisa protection nahi deta. HMAC + pepper DB leak par bhi offline brute force rokta hai.

**Q: `timingSafeEqual` kyun?**
A: `===` first mismatch par return karta hai — response time se character guess ho sakta hai. `timingSafeEqual` constant time.

**Q: JWT stateless hai to logout-everywhere?**
A: `tokenVersion` — token mein version, DB mein current version; mismatch = reject. Cost: per-request DB hit.

**Q: Soft delete mein unique email ka kya?**
A: Agar deleted customer ka email dobara signup ho, unique index block karega. Solution: partial unique index `{ email: 1 }` with `partialFilterExpression: { deletedAt: null }`, ya email ko tombstone karna.

**Q: Webhook raw body kyun?**
A: Signature raw bytes par banti hai. Parse + re-stringify se whitespace/key order badal kar verification fail ho jati hai.

**Q: Reservation ke liye TTL index kyun nahi?**
A: TTL index sirf document delete karta hai; humein stock release (side effect) chahiye. Isliye application sweeper.

**Q: Payment success par stock `committed` kyun?**
A: `held` = reserved, `committed` = sale final, dobara release nahi hoga. Cancel/refund flow mein `restocked`.

**Q: `lean()` kab nahi?**
A: Jab document methods/virtuals/save chahiye — jaise `payment.save()` state machine mein. Read-only DTO path par `lean()`.

**Q: Index zyada hone ka nuksan?**
A: Write latency + RAM. Har insert/update par index update. Sirf query shape se match karein; `explain()` se verify.

**Q: `findOneAndUpdate` `returnDocument: "after"` kyun?**
A: Updated document chahiye (naya stock), purana nahi. Mongoose purane `new: true` ka naya naam.

**Q: Checkout mein profile/address DB se kyun match?**
A: Client input tamper ho sakta hai. Name/phone/address saved record se match karwa kar order integrity aur fraud prevention.

**Q: `connectDB` global cache kyun?**
A: Dev HMR aur serverless warm starts par baar baar connection na bane. `global.mongoose` process-level cache.

---

## 18. File Cheat Sheet

| Concept | File |
|---|---|
| DB connection cache | `lib/mongodb.js` |
| Admin JWT | `lib/auth.js` |
| Customer JWT, bcrypt, cookie, DTO | `lib/customerAuth.js` |
| OTP HMAC + rate limit | `lib/otp.js` |
| Atomic stock | `lib/stock.js` |
| Reservation + release | `lib/reserve.js` |
| Payment state machine | `lib/payments.js` |
| Stock/status rules | `lib/product.js` |
| Checkout transaction + idempotency | `app/api/checkout/route.js` |
| Webhook signature + dedupe | `app/api/payments/webhook/route.js` |
| Sweeper | `instrumentation.js` |
| Page guard | `proxy.js` |
| Repo + DTO | `lib/repo/*.js`, `lib/repo/serialize.js` |
| Indexes | `lib/models/*.js` |
| Soft delete | `lib/repo/products.js`, `app/api/admin/products/[id]/route.js` |

---

**Aakhri tip:** Interview mein har jawab ka structure — **Definition → Why → Project example → Trade-off**. Is doc ka har section isi order mein hai.
