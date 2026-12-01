# Customer Authentication — Test Scenarios Checklist

> Har scenario ke 4 hisse: **Kaise karein → Expected → Kya dikhayein → Code kahan hai**
> Demo se pehle section 0 parhein (2 known issues).

---

## 0. Demo se pehle (zaroori)

| # | Cheez | Kyun |
|---|---|---|
| 1 | Demo email me **`+` na use karein** (ya pehle `noValidate` fix karein 4 forms me) | Browser ki native `type="email"` validation `+` par submit block kar deti hai → button "dead" lagta hai |
| 2 | `resend-otp` ka **purpose bug** fix karein (line 53-54) | Forgot-password ka "Resend code" galat (signup) OTP bhejta hai |
| 3 | Gmail inbox + MongoDB Compass (`storelo` DB) + DevTools khula rakhein | Har step ka proof inhi 3 jagah se milega |
| 4 | `.env.local` me `MONGODB_URI`, `CUSTOMER_JWT_SECRET`, `OTP_PEPPER`, `SMTP_*` | Warna OTP terminal fallback ya 500 |

Fix snippets:

```jsx
// components/auth/SignupForm.jsx, SigninForm.jsx, ForgotPasswordForm.jsx, LoginForm.jsx
<form onSubmit={handleSubmit} noValidate className="...">
```

```js
// app/api/auth/customer/resend-otp/route.js  (line ~53)
const code = await issueOtp(email, purpose);
const sent = await sendOtpEmail(email, code, purpose);
```

---

## 1. Signup + Email Verification

### S1 — Signup validation (4 negative cases, 1 minute)

**Kaise:** `/signup` par:
1. naam khali chhor kar submit → "Please enter your full name."
2. email `abc` → "Please enter a valid email."
3. password `123` → "Password must be at least 8 characters."
4. password aur confirm alag → "Passwords do not match."

**Expected:** button ke upar laal message, koi page reload nahi, DB me kuch nahi.

**Kya dikhayein:** Network tab me `POST /api/auth/customer/signup` → `400` + body `{"error":"NAME_REQUIRED"}` etc.

**Code:** `app/api/auth/customer/signup/route.js` lines 28-52.

---

### S2 — Duplicate email

**Kaise:** pehle se bane email se signup karein.

**Expected:** "This email is already registered. Please sign in." → `409 EMAIL_TAKEN`.

**Kya dikhayein:** DB me `customers` me wo email pehle se hai; `pendingsignups` me naya record nahi bana.

**Code:** route line 56-65 (`Customer.exists`).

---

### S3 — Happy signup: account abhi nahi banta (main demo point)

**Kaise:** naya email + password → Create account.

**Expected:** "Sending code…" → `/verify-email?email=...`.

**Kya dikhayein (DB, isi waqt):**
- `pendingsignups` → 1 doc: `passwordHash` **`$2b$12$…`** (bcrypt), `expiresAt` ~24h baad
- `customers` → **koi naya doc nahi**
- `otps` → 1 doc: `identifier`, `purpose: "signup"`, `codeHash` (64 hex chars), `attempts: 0`, `sendCount: 1`, `expiresAt` (+5 min)

**Code:** route lines 67-93, `lib/otp.js` `issueOtp`.

> Bolne ke liye: "Verification se pehle customer record hi nahi banta — fake email se account nahi ban sakta."

---

### S4 — OTP email

**Kaise:** Gmail kholen.

**Expected:** subject **"Verify your Storelo email"**, 6-digit code.

**Kya dikhayein:** `from` = `MAIL_FROM`, code 6 digits. (Agar SMTP creds na hon to terminal me `[OTP:signup] email → code` print hota hai — `lib/mailer.js` lines 26-30.)

---

### S5 — Wrong OTP + attempt counter

**Kaise:** galat 6 digits daalein.

**Expected:** "Incorrect code. Please try again." → `400 OTP_INVALID`.

**Kya dikhayein:** DB `otps.attempts` **1** ho gaya (live proof).

**Code:** `lib/otp.js` `verifyOtp` lines 107-114.

---

### S6 — OTP lock (5 wrong attempts)

**Kaise:** 5 dafa galat code.

**Expected:** 5th ke baad "Too many wrong attempts. Please request a new code." → `OTP_LOCKED`.

**Kya dikhayein:** `attempts: 5` DB me; sahi code bhi ab reject hoga.

**Code:** `MAX_ATTEMPTS = 5` (`lib/otp.js` line 8, 97-99).

---

### S7 — Correct OTP → account ban gaya

**Kaise:** Gmail wala sahi code daalein.

**Expected:** `/account` par redirect, sidebar me naam.

**Kya dikhayein:**
- DB `customers` → naya doc, `emailVerified: true`, `emailVerifiedAt` set, `tokenVersion: 0`
- `pendingsignups` → **0**, `otps` (purpose signup) → **0** (single-use + cleanup)
- DevTools → Application → Cookies → `customer_token` (**HttpOnly ✓**, Expires 30 din, SameSite Lax)
- Console me `document.cookie` → token **nahi** milta

**Code:** route lines 64-102; `setAuthCookie` (`lib/customerAuth.js` 64-72).

---

### S8 — OTP dobara use na ho (single-use)

**Kaise:** verify hone ke baad usi code ko dobara submit karein (Back button / dobara `/verify-email`).

**Expected:** fail — OTP doc delete ho chuka, ya `SIGNUP_EXPIRED`.

**Code:** `lib/otp.js` line 116 (`deleteOne`).

---

### S9 — OTP expiry (5 min)

**Kaise (demo trick):** Compass me `otps` doc ka `expiresAt` **past** me set karein → phir code submit karein.

**Expected:** "This code has expired. Please request a new one." → `OTP_EXPIRED`; doc delete.

**Code:** `lib/otp.js` lines 92-95.

> Asli demo me 5 min wait bhi kar sakte hain, lekin DB trick tez hai.

---

### S10 — Resend cooldown + hourly limit

**Kaise:**
1. Code aane ke foran baad "Resend code" → **429**, `retryAfter` ~57s, button "Resend in 57s" dikhata hai.
2. Compass me `sendCount: 3`, `windowStart: <ab>` set karein → resend → `429` (3 per hour).

**Code:** `lib/otp.js` `canSendOtp` (27-52); `resend-otp/route.js`.

---

### S11 — Pending signup expire (24h)

**Kaise:** Compass me `pendingsignups.expiresAt` past → verify try karein.

**Expected:** "Signup expired. Please create your account again." → `SIGNUP_EXPIRED`.

**Code:** `verify-email/route.js` lines 32-49.

---

## 2. Login + Session

### S12 — Guest ko account nahi milta (3 layers)

**Kaise:** Incognito me `/account/orders`.

**Expected:** `/signin?next=%2Faccount%2Forders` (307) — page render hi nahi hota.

**Kya dikhayein:**
- Network tab: `307` + `Location` header
- Naya tab `/api/auth/customer/me` → `401 {"error":"UNAUTHORIZED"}`
- `proxy.js` (page guard) + page ka `redirect` + API ka `401`

**Code:** `proxy.js` lines 25-49; `app/account/*/page.js`; `app/api/auth/customer/me/route.js`.

---

### S13 — Signin success

**Kaise:** sahi email/password.

**Expected:** `/account` (ya `next` wala page).

**Kya dikhayein:** DB `lastLoginAt` set, `failedLoginAttempts: 0`; cookie `HttpOnly`; JWT payload (jwt.io) me `sub`, `role`, `tokenVersion`, `exp`, `iat` — koi password/email nahi.

**Code:** `signin/route.js` 84-95, `createCustomerToken` (`lib/customerAuth.js` 40-50).

---

### S14 — Galat password: generic message + lockout

**Kaise:** 5 dafa galat password, phir 6th dafa **sahi** password.

**Expected:** pehli 5 → same "Email or password is incorrect." (`401`); 6th → "Too many attempts… 15 minutes" (`423`).

**Kya dikhayein:** DB `lockedUntil` (15 min aage), `failedLoginAttempts` 0 (lock hote waqt reset); Message generic hai — email registered hai ya nahi pata nahi chalta.

**Code:** `signin/route.js` 13-14, 44-70.

> Lock kholne ke liye (demo ke liye) Compass se `lockedUntil: null`.

---

### S15 — Unverified account signin

**Kaise:** Compass me kisi test customer ka `emailVerified: false` karein → signin.

**Expected:** `403 EMAIL_NOT_VERIFIED` + "Please verify your email before signing in." (UI me "Verify my email" link).

**Code:** `signin/route.js` 72-82 (password pehle verify hota hai, phir verified check — enumeration se bachne ke liye).

---

### S16 — Open redirect block

**Kaise:** `/signin?next=//evil.com` se login.

**Expected:** `/account` par jata hai, `//evil.com` par nahi. `redirectTo` response me `/account`.

**Code:** `safeNext` (`lib/customerAuth.js` 127-140).

---

### S17 — Session persist + tampered token

**Kaise:** browser band karke wapas `/account` (30 din tak valid); phir cookie ki value 1 harf badal dein → refresh.

**Expected:** pehla → logged in; doosra → `/signin` (signature verify fail).

**Code:** `verifyCustomerToken` (`lib/customerAuth.js` 52-60).

---

### S18 — Logout

**Kaise:** Sign Out.

**Expected:** `/` par redirect; DB me kuch nahi badalta (stateless JWT); cookie clear (`Max-Age=0`) + `cart_id` bhi clear.

**Code:** `signout/route.js`, `clearAuthCookies` (74-84).

> Note (agar poochhein): signout sirf browser se cookie hatata hai. Sab devices se logout karne ke liye `tokenVersion++` (jaisa reset me hota hai).

---

## 3. Forgot / Reset Password

### S19 — Enumeration band

**Kaise:** `/forgot-password` me pehle koi random email, phir asli email.

**Expected:** dono par **same** message: "If an account exists for this email, a reset code has been sent." (`200`). Random email par DB me kuch nahi banta.

**Code:** `forgot-password/route.js` 8-11, 27-30.

---

### S20 — Reset code galat / expire

**Kaise:** galat code → `400`; ya Compass me `otps.expiresAt` past kar ke → `400 OTP_EXPIRED`.

**Code:** `reset-password/route.js` 47-56, `lib/otp.js`.

---

### S21 — Reset success → purane saare sessions dead (**best demo**)

**Kaise:**
1. Ek browser/incognito me login rakhein (purana session).
2. Doosri window me forgot-password se reset karein.
3. Pehli window refresh karein.

**Expected:** naye password se auto-login; **purani window `/signin` par phenk di jati hai**.

**Kya dikhayein:** DB `tokenVersion` **0 → 1**; purana cookie `/api/auth/customer/me` → `401`; purana password → `401`; naya password → `200`.

**Code:** `reset-password/route.js` 66-71 + `getCustomerSession` (`lib/customerAuth.js` 100-102) jahan version compare hota hai.

> Bolne ke liye: "JWT stateless hai, revocation DB ke `tokenVersion` se hoti hai."

---

## 4. Authorization (login hona kaafi nahi)

### S22 — Doosre ka order cancel nahi hota

**Kaise:**
1. Customer A se login karein.
2. DB se Customer B ka order `_id` lein.
3. PowerShell:
```powershell
Invoke-WebRequest -Method POST -Uri "http://localhost:3000/api/account/orders/<B_ORDER_ID>/cancel" `
  -Headers @{ Cookie = "customer_token=<A_TOKEN>" } -UseBasicParsing
```

**Expected:** `404 NOT_FOUND` (query me `customerId: A._id` hai, is liye B ka order milta hi nahi).

**Bina cookie:** `401 UNAUTHORIZED`.

**Code:** `app/api/account/orders/[id]/cancel/route.js` lines 21-44.

---

### S23 — Kaunsi fields client ko jati hain

**Kaise:** `/api/auth/customer/me` response dekhein.

**Expected:** sirf `id, name, email, phone, address, emailVerified, joinedDate`. **`passwordHash` kabhi nahi**.

**Code:** `publicCustomer` (`lib/customerAuth.js` 109-123) + schema me `select: false`.

---

## 5. Demo ka tarteeb (10-12 min, instructor ke saamne)

| Minute | Scenario | One-line takeaway |
|---|---|---|
| 0-1 | S12 | "Guest ko page + API dono block" |
| 1-4 | S1 → S3 → S4 → S7 | "Account OTP ke baad banta hai; DB me 3 states dikhao" |
| 4-5 | S5 | "Wrong OTP + attempts counter" |
| 5-6 | S13 | "Cookie HttpOnly; JS se nahi padhi ja sakti" |
| 6-8 | S14 | "Generic error + 15 min lock" |
| 8-10 | S19 → S21 | "Reset se purane sessions dead (tokenVersion)" |
| 10-11 | S22 | "Authentication ≠ authorization" |
| 11-12 | S9/S10/S11 (koi ek) | "Expiry + rate limit production-ready" |

Agar waqt kam ho to ye 6 laazmi: **S12, S3, S7, S13, S14, S21**.

---

## 6. Instructor ke sawal (short answers)

- **Password kaise store hota hai?** bcrypt, cost 12, `select: false`; signin me explicitly select.
- **OTP?** 6-digit random, sirf HMAC-SHA256(pepper) DB me, 5 min, single-use, 5 attempts.
- **Session?** JWT (HS256) httpOnly cookie, 30 din; payload minimal; `tokenVersion` se revoke.
- **Rate limiting?** OTP 60s + 3/hour per email/purpose; login 5 fails → 15 min lock.
- **Enumeration?** Signin/forgot generic; signup `EMAIL_TAKEN` (known trade-off).
- **CSRF?** `SameSite=Lax` + JSON content-type; dedicated CSRF token nahi (limitation).
- **Tests?** Manual UI + API (PowerShell/Postman) + DB verification; happy path + negative cases.

---

## 7. Known limitations (imandaari se bata dein)

1. `resend-otp` purpose bug (section 0).
2. `+` wale email par native browser validation (section 0).
3. Signup me rate-limit check pending upsert ke **baad** hai — 429 par bhi pending doc reh jata hai.
4. Signup `EMAIL_TAKEN` se email existence reveal hoti hai.
5. JSON APIs par CSRF token nahi.
6. Forgot-password ka "resend" rate-limit par 429 deta hai (signin/reset flows me silent hota hai) — inconsistent UX.
