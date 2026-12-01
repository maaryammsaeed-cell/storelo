# Database Interview Prep — MongoDB (70%) + SQL (30%)

> Fresh / 0-1 year level, interviewer = Senior DB Engineer.
> Ye guide aapke hi **storelo** project ke models par based hai, is liye har concept ka real example mojood hai.

---

## 0. Interview ka mental model

Senior interviewer fresh candidate se ye 4 cheezein check karta hai:

1. **Fundamentals clear hain?** (index, normalization, ACID, transaction)
2. **Project sach mein samajhta hai?** (copy-paste nahi kiya)
3. **Trade-off soch sakta hai?** ("kab embed, kab reference")
4. **Debug kar sakta hai?** (query slow ho to kya karega)

Aapka edge: aapke project mein pehle se **unique index, sparse index, TTL index, text index, compound index, idempotency key, atomic stock hold, snapshot pattern** hai. Ye sab interviewer ko dikhana hai — bas naam aur "kyun" pata hona chahiye.

**Answer formula (har technical sawaal ke liye):**
`Definition (1 line) → Mera project mein example → Trade-off / kab nahi use karna`

---

## 1. 60-second self intro (yaad kar lein)

> "Main ne Next.js par ek e-commerce store banaya hai — storelo. Database MongoDB hai, Mongoose ke through. Design ka main soch ye tha ke read-heavy catalogue aur order flow ko fast rakhna hai. Products aur orders alag collections hain, order ke andar product ka **snapshot** store hota hai taake product baad mein badle to purana order na badle. Checkout par maine **idempotency key** aur **atomic stock hold** use kiya hai taake double order aur overselling na ho. Cart ke liye **TTL index** hai jo 30 din baad khud clean ho jata hai. Ab main SQL bhi seekh raha hoon taake relational trade-offs compare kar sakoon."

Isme 6 keywords hain jo interviewer ko hook karenge: snapshot, idempotency, atomic, TTL, index, trade-off.

---

## 2. MongoDB core — jo zaroor aana chahiye

### 2.1 Document model
- MongoDB **BSON** documents store karta hai (JSON ka binary form), max **16 MB per document**.
- Schema-less = flexible, lekin **schema-less ka matlab schema na hona nahi** — validation Mongoose/JSON Schema se aata hai.
- `_id` default **ObjectId = 12 bytes**: 4-byte timestamp + 5-byte random + 3-byte counter. Is liye roughly time-ordered hota hai (pagination ke liye useful).
- Writes **single document level par atomic** hoti hain.

### 2.2 Embed vs Reference (sab se zyada poocha jata hai)
| Situation | Decision |
|---|---|
| 1:1, ya 1:few (bounded) | **Embed** (order ke andar items) |
| Data saath hi read hota hai | **Embed** |
| 1:many **unbounded** (comments, logs) | **Reference** |
| Many-to-many | **Reference** |
| Document 16 MB ke qareeb | **Reference** |
| Alag alag access patterns | **Reference** |

**Project example:** `Order.items` embedded hai kyunki order hamesha items ke saath read hota hai aur items bounded hain (ek order mein 5-50 items). Lekin `Order.customerId` reference hai kyunki customer independent entity hai aur uski apni collection hai.

**Trap:** unbounded array embed karna (jaise har product ke saare reviews) — document grow hota rehta hai, 16 MB limit, aur update slow.

### 2.3 Normalization vs Denormalization (Mongo vs SQL)
- SQL: normalize karo, JOIN se jodo. MongoDB: **denormalize karo, duplicate karo, read fast karo** — lekin duplicate data ko update karna padta hai.
- Aapke project mein `Order.items` mein `title` aur `price` duplicate hain — ye **intentional denormalization (snapshot)** hai. Reason: invoice/order history immutable honi chahiye.

### 2.4 Indexes — asli interview ka 60%
**Bina index:** COLLSCAN (poora collection scan).
**Index ke saath:** IXSCAN.

Types:
- **Single field** — `{ email: 1 }`
- **Compound** — `{ status: 1, createdAt: -1 }`
- **Unique** — duplicate rokta hai (email, orderNumber, checkoutKey)
- **Sparse** — sirf un docs ko index karta hai jahan field **mojood** ho (legacyId)
- **Partial** — condition ke saath: `{ status: 1 }, { partialFilterExpression: { status: "active" } }`
- **TTL** — date field par, `expireAfterSeconds`; background thread **har 60 sec** chalta hai; cascade delete nahi karta
- **Text** — full-text search; **ek collection par sirf EK text index**
- **Multikey** — array field par automatically ban jata hai
- **Hashed / 2dsphere / wildcard** — sharding key, geo, unknown fields

**Rules jo ratna hai:**
1. **Prefix rule:** `{a:1, b:1, c:1}` in queries ko serve karta hai: `a`, `a+b`, `a+b+c`. `b` ya `b+c` ko **nahi**.
2. **ESR rule** (compound index field order): **E**quality → **S**ort → **R**ange.
3. **Covered query:** query + projection ke saare fields index mein hon → MongoDB document read hi nahi karta (no FETCH stage). Fastest.
4. Har extra index **write slow** karta hai aur RAM leta hai. Blindly index na lagao.
5. `explain("executionStats")` dekho: `totalDocsExamined` vs `nReturned` — agar 1000 examine kar ke 5 return ho rahe hain, index galat hai.

**Aapke project ke indexes (yaad rakhein):**
```js
Order:   { checkoutKey: 1 } unique          // double order block
         { orderNumber: 1 } unique
         { customerId: 1, createdAt: -1 }   // order history
         { status: 1, createdAt: -1 }       // admin filter
         { paymentId: 1 } sparse
Product: { deletedAt: 1, category: 1, createdAt: -1 }  // listing
         { title: "text", description: "text" }        // search
         { legacyId: 1 } unique sparse                  // migration
Cart:    { updatedAt: 1 } TTL 30 din                   // auto cleanup
         { "reservation.expiresAt": 1 }                // expiry job
Payment: { providerPaymentId: 1 } unique sparse
         { status: 1, expiresAt: 1 }
         { "events.id": 1 }                            // webhook dedupe
```

### 2.5 Aggregation pipeline
Stages: `$match`, `$project`, `$group`, `$sort`, `$limit`, `$lookup`, `$unwind`, `$facet`, `$addFields`, `$count`.

**Performance rules:**
- `$match` **sab se pehle** rakho (index use ho).
- `$project` early karo — data chhota karo.
- `$lookup` = left outer join; `foreignField` par **index zaroori**.
- `$unwind` ke baad docs multiply hote hain — pehle filter karo.
- 100 MB se zyada memory → `allowDiskUse: true` (slow).
- Har stage ka output 16 MB limit.

Example (admin dashboard):
```js
Order.aggregate([
  { $match: { status: "Delivered" } },
  { $group: { _id: "$customerId", orders: { $sum: 1 }, spent: { $sum: "$totalAmount" } } },
  { $sort: { spent: -1 } },
  { $limit: 10 },
]);
```

### 2.6 Transactions & concurrency
- Multi-document ACID transactions **replica set** par kaam karti hain (standalone par nahi).
- Default max runtime **60 seconds**.
- `session.withTransaction()` use karo; retry `TransientTransactionError` par.
- **Single document atomic hai** — is liye `$inc` + conditional filter race-proof hai:
```js
Product.findOneAndUpdate(
  { _id: id, stock: { $gte: qty } },   // condition
  { $inc: { stock: -qty } },           // atomic decrement
  { returnDocument: "after" }
);
```
Agar `null` aaya → stock kam hai → 409. **Ye overselling rokta hai.**

- **Aapke project ka gap (interviewer yahan pakad sakta hai):** `reserveCart` multiple products par loop chalta hai, har product alag document hai. Beech mein fail ho to code manually rollback karta hai. Behtar: **transaction** (replica set) ya **saga/compensation**. Ye khud bol dena = maturity ka proof.
- **Idempotency:** `checkoutKey` unique index + duplicate key (E11000) catch → same order return. Client retry par double order nahi banta.
- **Counter pattern** (order number):
```js
Counter.findOneAndUpdate({ _id: "order" }, { $inc: { seq: 1 } }, { upsert: true, new: true });
```
Atomic hai, race-safe.

### 2.7 Replication & sharding (bas concept level)
- **Replica set:** 1 primary + 2 secondary. Primary writes, secondary replicate karte hain via **oplog** (capped collection). Primary down → election.
- **Write concern:** `w:1` fast but risk; `w:"majority"` safe.
- **Read concern:** `local`, `majority`, `snapshot`.
- **Read preference:** primary (strong consistency), secondaryPreferred (scale reads, stale ho sakta hai).
- **Sharding:** data ko multiple shards mein todna. `mongos` router, config servers metadata. **Shard key** high cardinality + low frequency + non-monotonic hona chahiye. Monotonic key (jaise timestamp) → ek hi shard par hot spot.
- **Replication = availability/backup. Sharding = horizontal scale.** Dono alag cheezein hain.

### 2.8 Performance debugging (scenario answer)
"Query slow hai" → ye steps:
1. `explain("executionStats")` — COLLSCAN ya IXSCAN? `totalDocsExamined`?
2. Missing/wrong index? Prefix rule check karo.
3. `$match` pipeline mein pehle hai?
4. `$lookup` ke foreignField par index?
5. Projection lagao — sirf zaroori fields.
6. `.lean()` use karo (Mongoose overhead hatao).
7. Deep `skip()` → range pagination (`createdAt < lastSeen`).
8. Non-prefix regex (`/foo/`) index use nahi karta → text index ya anchored regex (`/^foo/`).
9. Profiler: `db.setProfilingLevel(2)`, slowms threshold.

---

## 3. SQL — 30% (fresh level ke liye kaafi)

### 3.1 Normalization
- **1NF:** atomic values, repeating groups nahi.
- **2NF:** 1NF + composite key par partial dependency nahi.
- **3NF:** 2NF + transitive dependency nahi (non-key field sirf key par depend kare).
- **BCNF:** har determinant candidate key ho.
- **Denormalization:** read performance ke liye jaan bujh kar duplicate — reporting/analytics mein common.

### 3.2 Keys & constraints
- **PK** (unique + not null), **FK** (referential integrity), **UNIQUE**, **CHECK**, **DEFAULT**.
- `ON DELETE CASCADE / RESTRICT / SET NULL` — kab kya.
- Composite PK, surrogate vs natural key.

### 3.3 Joins
- INNER, LEFT, RIGHT, FULL, CROSS, SELF.
- "Jo rows match nahi karti" → `LEFT JOIN ... WHERE right.id IS NULL` ya `NOT EXISTS`.
- **N+1 problem:** loop mein query — 1 + N queries. Fix: JOIN ya `WHERE id IN (...)`.

### 3.4 Indexes (SQL)
- Default **B-tree**; hash, GIN/GiST (Postgres), full-text.
- **Composite index leftmost prefix** rule (Mongo jaisa hi).
- **Covering index:** query ke saare columns index mein → table lookup nahi.
- **Selectivity:** high-cardinality columns (email) achhe; low (gender) kam.
- Har index INSERT/UPDATE slow karta hai.
- `EXPLAIN` / `EXPLAIN ANALYZE` → seq scan vs index scan, cost.

### 3.5 ACID & isolation
- **A**tomicity, **C**onsistency, **I**solation, **D**urability.
- Isolation levels: Read Uncommitted → Read Committed (Postgres default) → Repeatable Read (MySQL InnoDB default) → Serializable.
- Anomalies: dirty read, non-repeatable read, phantom read, lost update, write skew.
- **MVCC:** readers writers ko block nahi karte.
- Deadlock: do transactions ek doosre ka lock wait kar rahe → DB ek ko rollback karta hai. Fix: consistent lock ordering, chhoti transactions.

### 3.6 Queries jo aa sakti hain
```sql
-- Top 5 customers by spend
SELECT customer_id, SUM(total) AS spent
FROM orders
WHERE status = 'Delivered'
GROUP BY customer_id
HAVING SUM(total) > 1000
ORDER BY spent DESC
LIMIT 5;

-- 2nd highest salary (window function)
SELECT * FROM (
  SELECT *, DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk FROM employees
) t WHERE rnk = 2;
```
- `WHERE` row filter (GROUP BY se pehle), `HAVING` group filter (baad mein).
- Window functions: `ROW_NUMBER`, `RANK`, `DENSE_RANK`, `LAG`, `LEAD`, `SUM() OVER`.
- CTE: `WITH x AS (...)`; recursive CTE for hierarchy.

### 3.7 SQL vs MongoDB (comparison table — ratna hai)
| | SQL | MongoDB |
|---|---|---|
| Schema | Fixed, enforced | Flexible, app-level |
| Relations | JOIN | Embed / `$lookup` |
| Scaling | Vertical + read replicas | Horizontal sharding built-in |
| Transactions | Native, mature | Replica set, 4.0+ |
| Best for | Complex relations, reporting, money | Flexible/rapid, document-shaped data |
| Normalization | Default | Denormalization common |

---

## 4. Aapke project ke 6 "hero" points (interview mein actively bolna)

1. **Idempotency** — `checkoutKey` unique index; retry par double order nahi.
2. **Atomic stock hold** — conditional `findOneAndUpdate` + `$inc`; oversell impossible.
3. **Snapshot in order items** — product price/title change se purana order nahi badalta.
4. **TTL index** — cart 30 din baad auto-delete; manual cleanup job nahi.
5. **Sparse unique index** — `legacyId` sirf un docs par unique jahan field hai (migration ke liye).
6. **Derived fields ka risk** — `ordersCount` / `totalSpent` customer par cached hain; drift ho sakta hai. Solution: transaction mein update, ya event-driven recompute, ya on-read aggregate.

Aur ek **honest limitation** (senior ko impress karta hai): multi-item reservation transaction ke bagair manual rollback par hai; production mein replica set + transaction ya outbox pattern use karta.

---

## 5. Rapid-fire Q&A (short answers)

**MongoDB**
1. MongoDB kya hai? — Document-oriented NoSQL DB, BSON, flexible schema, horizontal scale.
2. SQL vs Mongo kab? — Complex relations/reporting/money → SQL; flexible, document-shaped, rapid → Mongo.
3. Default `_id`? — ObjectId, 12 bytes, ~time-ordered.
4. Document size limit? — 16 MB.
5. Atomicity kis level par? — Single document.
6. Multi-doc transaction ke liye? — Replica set + session.
7. Index kya karta hai? — Query ko scan se lookup mein badalta hai; write cost barhata hai.
8. Compound index prefix rule? — Sirf leftmost fields serve hote hain.
9. Covered query? — Saare fields index mein, doc read nahi hota.
10. Sparse vs partial index? — Sparse: field missing wale skip; partial: expression wale docs.
11. TTL index kaise kaam karta hai? — Background thread har 60s, date field par, cascade nahi.
12. Text index kitne? — Ek collection par ek.
13. `$lookup` kya hai? — Left outer join; foreignField par index chahiye.
14. Shard key kaise choose? — High cardinality, low frequency, non-monotonic.
15. Replication vs sharding? — Availability vs horizontal scale.
16. `w:majority` kyun? — Write majority replicas par confirm, durability.
17. Overselling kaise roken? — Conditional `$inc` ya transaction + unique constraints.
18. `skip()` slow kyun? — N docs scan karke discard karta hai; range pagination use karo.
19. `.lean()` kya karta hai? — Mongoose documents ke bajaye plain JS object, faster.
20. `countDocuments` vs `estimatedDocumentCount`? — Accurate (query) vs metadata estimate (fast).
21. Unique index + missing field? — Sirf ek doc missing/null allowed, warna sparse/partial.
22. Regex index kab use karta hai? — Sirf anchored prefix `/^abc/`.
23. E11000 error? — Duplicate key; idempotency ke liye catch karo.
24. `$facet` kab? — Ek hi pass mein multiple aggregations (dashboard).
25. Aggregation memory limit? — 100 MB/stage, `allowDiskUse` se bypass.

**SQL**
26. Normalization kya? — Redundancy kam karna, 1NF/2NF/3NF.
27. 3NF? — Transitive dependency na ho.
28. Denormalization kab? — Read-heavy/reporting, trade-off write complexity.
29. PK vs unique? — PK not null + one per table; unique null allow kar sakta hai.
30. FK ka faida? — Referential integrity; cascade options.
31. INNER vs LEFT join? — Match only vs left table ke saare rows.
32. WHERE vs HAVING? — Rows vs groups.
33. Index leftmost prefix? — Composite index ka pehla column zaroori.
34. Covering index? — Query index se hi satisfy ho.
35. ACID? — Atomicity, Consistency, Isolation, Durability.
36. Isolation levels? — RU, RC, RR, Serializable; anomalies kam hote jate hain.
37. Phantom read? — Same query dobara chalao to naye rows aa jayein.
38. Deadlock? — Circular lock wait; DB victim rollback karta hai.
39. N+1? — Loop mein query; JOIN/IN se fix.
40. EXPLAIN? — Query plan: seq scan vs index scan, cost.

---

## 6. Aaj ka crash plan (4-5 ghante)

| Time | Kya |
|---|---|
| 45 min | Section 2.4 indexes + 2.6 transactions (sab se zyada poocha jata hai) |
| 30 min | Apne models khol kar har index ka "kyun" bolo (Order, Product, Cart, Payment) |
| 30 min | Section 3 SQL — normalization, joins, ACID, isolation |
| 20 min | Section 5 rapid-fire — khud se jawab do, dekhein |
| 30 min | Section 4 hero points — bina dekhe bol kar practice |
| 60 min | **Mock interview** (main poochhunga) |
| 20 min | Feedback par dobara kaam |

---

## 7. Mock interview scorecard (main isi par marks dunga)

| Area | Weight |
|---|---|
| Fundamentals accuracy | 30% |
| Project depth / real examples | 25% |
| Trade-off thinking | 20% |
| Debugging/scenario approach | 15% |
| Communication (structured, concise) | 10% |

**Red flags:** "pata nahi" bina sochne ke, buzzwords bina example, index ko "fast banata hai" se aage kuch na bolna, project ke apne code ka na pata hona.

**Green flags:** "depends" + condition batana, trade-off batana, limitation khud admit karna, real numbers/examples dena.
