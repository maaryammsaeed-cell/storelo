# Customer Authentication System — Guide & Demo Script

> Storelo · MongoDB + Next.js (App Router) · Session cookie JWT
> Ye doc do kaam karta hai: (1) instructor ko explain karne ka structure, (2) live demo/test karne ka step-by-step script.

---

## 1. 60-second pitch (jo sab se pehle bolein)

> "Storelo me customer authentication scratch se banaya hai — koi NextAuth/Auth.js use nahi kiya.
> Signup par pehle sirf ek **pending signup** banta hai, account nahi. Email par 6-digit OTP jata hai.
> OTP verify hone ke baad hi `Customer` document banta hai aur user login ho jata hai.
> Login par **JWT** httpOnly cookie me set hota hai (30 din), jise har server component aur protected API verify karti hai.
> Password **bcrypt (12 rounds)** se hash hota hai, OTP **HMAC-SHA256 + pepper** se, aur password reset par `tokenVersion` barha kar saare purane sessions invalid ho jate hain."

One-liner architecture:

```
Browser ──► Next.js Route Handler (/api/auth/customer/*) ──► MongoDB
   │                    │
   │                    ├── bcryptjs  → password hash
   │                    ├── jose      → JWT sign/verify (HS256)
   │                    ├── otp.js    → 6-digit OTP + HMAC + rate limit
   │                    └── mailer.js → Nodemailer (Gmail SMTP)
   │
   └── httpOnly cookie: customer_token (JWT)
                │
                ├── proxy.js           → /account/* guard (edge-style)
                ├── getCustomerSession → server pages + APIs
                └── tokenVersion       → "logout everywhere" / reset ke baad invalid
```

---

## 2. File map (jo instructor poochh sakta hai "ye kahan hai?")

| Layer | File | Kaam |
|---|---|---|
| Cookie/JWT/password helpers | `lib/customerAuth.js` | token banana/verify, cookie set/clear, bcrypt, `publicCustomer()` |
| OTP engine | `lib/otp.js` | 6-digit code, HMAC hash, TTL, attempts, 60s + 3/hour rate limit |
| Email | `lib/mailer.js` | Nodemailer transporter, dev fallback (terminal me OTP) |
| DB connection | `lib/mongodb.js` | global cached mongoose connection (dev me hot-reload safe) |
| Models | `lib/models/Customer.js` | user + auth fields (`passwordHash select:false`, `tokenVersion`, lock fields) |
| | `lib/models/PendingSignup.js` | 24h TTL, verified hone tak account yahan |
| | `lib/models/Otp.js` | email+purpose unique, TTL index on `expiresAt` |
| Route guard | `proxy.js` | `/account/*` sirf logged-in ke liye (middleware ka Next 16 naam) |
| APIs | `app/api/auth/customer/signup` | validate → pending upsert → OTP mail |
| | `app/api/auth/customer/verify-email` | OTP verify → Customer create → cookie |
| | `app/api/auth/customer/signin` | bcrypt verify → lockout → cookie |
| | `app/api/auth/customer/forgot-password` | reset OTP (generic response) |
| | `app/api/auth/customer/reset-password` | OTP verify → naya hash → `tokenVersion++` → cookie |
| | `app/api/auth/customer/resend-otp` | cooldown ke saath dobara code |
| | `app/api/auth/customer/signout` | cookie clear |
| | `app/api/auth/customer/me` | current user JSON (401 agar guest) |
| Pages | `app/signup`, `app/signin`, `app/verify-email`, `app/forgot-password`, `app/account/*` | UI + server-side session reads |
| Guarded API example | `app/api/account/orders/[id]/cancel/route.js` | session + **ownership** check |

---

## 3. Flows (jo diagram/bol kar samjhayein)

### A) Signup → Verify → Logged in

1. `POST /api/auth/customer/signup` — name/email/password validate (`isEmail`, `passwordProblem`).
2. `Customer.exists({email})` → pehle se account? → `409 EMAIL_TAKEN`.
3. Password ka **bcrypt hash** ban kar `PendingSignup` me upsert (TTL 24h). **Yahan tak koi Customer nahi banta.**
4. `canSendOtp()` → 60s cooldown / 3 per hour check.
5. `issueOtp()` → random 6-digit code, `hashCode = HMAC-SHA256(pepper, code)` DB me, plain code sirf email me.
6. Email jata hai (subject: *Verify your Storelo email*).
7. `POST /api/auth/customer/verify-email` — code ka hash compare (`timingSafeEqual`), expiry/attempts check, success par OTP doc delete (single-use).
8. `Customer.create({ ..., emailVerified: true })` + `PendingSignup` delete.
9. JWT sign → `Set-Cookie: customer_token` → redirect `next` ya `/account`.

### B) Signin

- Email+password required → `Customer.findOne().select("+passwordHash")`.
- User na mile to **dummy hash** se bcrypt chalaya jata hai (timing attack se bachne ke liye), phir generic error.
- Password galat → `failedLoginAttempts++`, 5 par `lockedUntil = now + 15 min`.
- Password sahi + `emailVerified` false → `403 EMAIL_NOT_VERIFIED` (yahan email existence leak nahi hoti kyunki password pehle verify hota hai).
- Success → counters reset, `lastLoginAt`, JWT cookie.

### C) Protected pages (3 layers)

1. `proxy.js` — `/account` prefix, token verify, warna `/signin?next=...`.
2. Har account page me `await connection(); getCustomerSession(); if (!customer) redirect(...)`.
3. Protected APIs me bhi `getCustomerSession()` + ownership check (e.g. cancel order par `customerId: customer._id`).

### D) Forgot / Reset password

- `forgot-password` hamesha **generic** jawab deta hai ("If an account exists...") — email enumeration band.
- OTP purpose `"reset"`, 5 min, 5 attempts.
- Reset par: naya bcrypt hash + `tokenVersion++` → **jwtVersion mismatch** se purani har cookie dead.
- Reset ke baad direct login (naya cookie).

### E) Logout

- `POST /api/auth/customer/signout` → `customer_token` + `cart_id` cookies clear.
- "Logout everywhere" ka strong version: `tokenVersion++` (jaisa reset me hota hai).

---

## 4. Security decisions (viva ke liye ready rakhein)

| Decision | Why |
|---|---|
| bcryptjs, **cost 12** | Slow by design (~250ms), rainbow tables ke against salt. |
| `passwordHash: { select: false }` | Galti se bhi query se password bahar na aaye; signin me explicitly `.select("+passwordHash")`. |
| JWT **httpOnly** cookie | JS `document.cookie` se read nahi hota → XSS se token chori mushkil. |
| `sameSite: "lax"`, `secure` in prod, `path: "/"` | CSRF kam, production me sirf HTTPS. |
| JWT payload me sirf `sub`, `role`, `tokenVersion` | Sensitive data token me nahi. |
| `tokenVersion` DB me | Stateless JWT ko revoke karne ka tareeqa (password reset / force logout). |
| OTP **HMAC + pepper** | DB leak ho jaye to bhi OTP reverse na ho; pepper `.env.local` me. |
| OTP single-use + 5 min + 5 attempts | Replay aur brute force (10^6 space) dono block. |
| 60s resend cooldown + **3 per hour** | Email spam / SMTP abuse se bachao. |
| `PendingSignup` 24h TTL | Adhoora signup DB me hamesha ke liye na rahe. |
| Login lockout 5 fails / 15 min | Password guessing slow. |
| Generic "Email or password is incorrect" | Account enumeration. |
| Forgot-password ka generic jawab | Same wajah. |
| Timing-safe compare + dummy hash | Timing side-channel. |
| `safeNext()` whitelist | Open-redirect se bachao (`next=//evil.com` block). |
| TTL indexes MongoDB par | Cleanup app code me nahi, DB khud karta hai. |

---

## 5. DEMO SCRIPT (test kar ke dikhana) — ~10 minute

### Setup (demo se pehle)

```bash
npm run dev
# .env.local me hona chahiye: MONGODB_URI, CUSTOMER_JWT_SECRET (32+ chars),
# OTP_PEPPER, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM
```

- Ek **fresh email** rakhein (jaise `yourname+demo@gmail.com` — lekin pehle neeche "Demo se pehle fix" parhein).
- Gmail usi browser me ya phone par khula rakhein.
- MongoDB Compass / `mongosh` khula rakhein, database: `storelo`.

---

### Test 1 — Guest ko andar nahi aane deta (10 sec)

1. Incognito window me `http://localhost:3000/account/orders` kholein.
2. **Expected:** URL ban jaye `/signin?next=%2Faccount%2Forders` — page render hi nahi hota.
3. Naya tab: `http://localhost:3000/api/auth/customer/me` → **`401 {"error":"UNAUTHORIZED"}`**.

> Bolne ke liye: "Guard do jagah hai — `proxy.js` page level par, aur API khud session check karti hai."

---

### Test 2 — Signup + OTP + account creation (main demo)

1. `/signup?next=/account` → name, email, password (8+ chars), confirm → **Create account**.
2. Button "Sending code…" → page `/verify-email?email=...` par.
3. Gmail check karein → subject **"Verify your Storelo email"**, 6-digit code.
4. **DB dikhayein (abhi):** `pendingsignups` me 1 doc — `passwordHash` `$2b$12$...` se shuru hota hai, `expiresAt` ~24h baad. **`customers` me abhi kuch nahi.**
5. **Galat code** daalein → "Incorrect code. Please try again." → DB me `attempts: 1` (attempt counter live dikhayein).
6. **Sahi code** → `/account` par redirect, sidebar me naam.
7. **DB dikhayein (baad me):** `customers` me naya doc `emailVerified: true`, `pendingsignups` **0**, `otps` **0** (single-use delete).

> Bolne ke liye: "Account sirf OTP ke baad banta hai — is liye fake emails DB me customers nahi banate."

---

### Test 3 — Cookie / session (DevTools)

1. DevTools → **Application → Cookies → localhost:3000** → `customer_token` dikhega, **HttpOnly ✓**.
2. DevTools **Console** me: `document.cookie` → token **nahi** milega (httpOnly proof).
3. `/account` refresh → logged in rehta hai.
4. `jwt.io` me token paste (secret kabhi na dikhayein) → payload: `sub` (customer id), `role: "customer"`, `tokenVersion`, `iat`, `exp`.

---

### Test 4 — Galat password + account lock (security demo)

1. Sign out karein.
2. `/signin` par **galat password 5 dafa** → har dafa same generic message "Email or password is incorrect."
3. 5th ke baad 6th attempt → **"Too many attempts. Please try again in 15 minutes."** (423)
4. DB: `failedLoginAttempts` aur `lockedUntil` dikhayein.
5. (Demo ke liye) Compass se `lockedUntil` hata dein → sahi password se login → `/account`.

> Bolne ke liye: "Message generic hai taake pata na chale email registered hai ya nahi; lockout brute force rokta hai."

---

### Test 5 — Forgot password + purane sessions kill

1. `/forgot-password` me **koi bhi random email** daalein → wahi generic message (enumeration band). Dikhayein.
2. Apna asli email daalein → reset code email par.
3. Naya password set karein → seedha `/account` (auto-login).
4. DB: `tokenVersion` **1 barh gaya**.
5. **Strong demo:** pehle se khuli purani tab (jo Test 2 me login thi) refresh karein → `/signin` par phenk di jayegi.

> Bolne ke liye: "JWT stateless hai, lekin DB ka `tokenVersion` compare hota hai — is liye password badalne par saare purane devices logout."

---

### Test 6 — Doosre ka order cancel nahi kar sakte (authorization ≠ authentication)

```bash
# Customer A ka cookie, Customer B ke order id par:
curl -i -X POST http://localhost:3000/api/account/orders/<B_ORDER_ID>/cancel \
  -H "Cookie: customer_token=<A_TOKEN>"
# Expected: 404 NOT_FOUND (query me customerId: A._id hai)
```

> Bolne ke liye: "Login hona kaafi nahi — ownership bhi check hoti hai."

---

### Test 7 — SMTP working

- Inbox me aayi OTP email dikhayein (from `MAIL_FROM`).
- Optional: agar SMTP creds hatayein to `lib/mailer.js` **dev fallback** — OTP terminal me print hota hai. (Demo ke liye risky, sirf bata dein.)

---

### Negative tests table (agarye poochhe "kya kya test kiya?")

| Input | Expected |
|---|---|
| Signup: duplicate email | `409 EMAIL_TAKEN` |
| Signup: password < 8 chars | `400 PASSWORD_WEAK` |
| Signup: password ≠ confirm | `400 PASSWORD_MISMATCH` |
| Signup: invalid email | `400 EMAIL_INVALID` |
| Resend within 60s | `429 OTP_RATE_LIMIT` + `retryAfter` |
| 4th OTP in 1 hour | `429` (3/hour limit) |
| OTP 6 galat | `OTP_LOCKED` (naya code maangein) |
| OTP 5 min baad | `OTP_EXPIRED` |
| OTP dobara use | fail (single-use delete) |
| Signin: galat password ×5 | `423 ACCOUNT_LOCKED` |
| Signin: unverified account | `403 EMAIL_NOT_VERIFIED` |
| `/account` bina cookie | `307 → /signin?next=...` |
| `/api/auth/customer/me` bina cookie | `401` |
| `next=//evil.com` | `safeNext` fallback `/account` |
| Password reset ke baad purana cookie | invalid (`tokenVersion` mismatch) |

---

## 6. Instructor ke mumkin sawal + jawab

**Q: NextAuth kyun nahi use kiya?**
A: Requirement tha auth flow khud implement karna — is se hashing, OTP, session, rate limit, enumeration har layer control me hai.

**Q: Session vs JWT?**
A: Stateless JWT (scaling friendly) + DB ka `tokenVersion` for revocation. Cookies httpOnly hain.

**Q: Password kahan store hota hai signup ke waqt?**
A: `PendingSignup` me bcrypt hash; Customer record verify ke baad banta hai. 24h TTL.

**Q: OTP plain kyun nahi store kiya?**
A: DB leak hone par OTP use ho jata; HMAC+pepper se sirf hash rehta hai.

**Q: Rate limit kis level par?**
A: Per email + purpose, `Otp` doc me `sendCount`/`windowStart` — 60s cooldown, 3/hour. Login lock 5 fails/15 min.

**Q: Middleware kahan hai? Next 16 me?**
A: Root ka `proxy.js` (Next 16 me `middleware.js` ka naya naam) — matcher `/account` prefix protect karta hai.

**Q: Agar cookie chori ho jaye?**
A: 30-day expiry, httpOnly + SameSite. Revoke karne ke liye `tokenVersion++` (reset flow yahi karta hai) ya user ko force-logout.

**Q: Email enumeration?**
A: Signin aur forgot-password generic jawab dete hain. **Signup** `EMAIL_TAKEN` return karta hai — ye known trade-off hai (UX vs privacy).

**Q: Tests kaise kiye?**
A: Manual + API-level (curl/Postman) happy path aur negative cases; DB me har step verify kiya (pending → customer, OTP delete, attempts, lock, tokenVersion).

---

## 7. Demo se pehle ye 2 cheezein theek kar lein

1. **`+` wale email par form submit nahi hota** (browser ki native `type="email"` validation).
   Fix: `SignupForm`, `SigninForm`, `ForgotPasswordForm`, `LoginForm` ke `<form>` par `noValidate` — phir server ki `isEmail` validation chalti hai.
   Warna demo ke liye **`+` ke baghair** email use karein.
2. **`app/api/auth/customer/resend-otp/route.js` me bug:** line 53-54 hamesha `purpose = "signup"` use karta hai, chahay request `reset` ho. Is liye forgot-password ka **"Resend code"** galat (signup) OTP bhejta hai. Fix: `issueOtp(email, purpose)` + `sendOtpEmail(email, code, purpose)`.

Chhoti baatein jo instructor poochh sakta hai (imandaari se bata dein):

- Signup me rate-limit check **pending upsert ke baad** hai — 429 aane par bhi pending doc reh jata hai.
- Signup `EMAIL_TAKEN` se email existence reveal hoti hai.
- JSON APIs par CSRF token nahi; `SameSite=Lax` + JSON content-type par bharosa hai.

---

## 8. Slide outline (agar 6-7 slides banane hon)

1. **Problem** — guest checkout vs account, order tracking.
2. **Architecture** — upar wala diagram.
3. **Signup flow** — pending signup → OTP → customer (diagram).
4. **Signin & session** — bcrypt, JWT cookie, lockout.
5. **Security table** — section 4 ki 6-7 rows.
6. **Live demo** — section 5 ke tests 1-5.
7. **Known limitations + next steps** — section 7.
