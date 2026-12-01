// Purane orders ko customer account se jodo (email match ke zariye).
// Dry run:  node --env-file=.env.local scripts/backfill-order-customers.mjs
// Apply:    node --env-file=.env.local scripts/backfill-order-customers.mjs --apply
import mongoose from "mongoose";

const APPLY = process.argv.includes("--apply");

await mongoose.connect(process.env.MONGODB_URI);
const db = mongoose.connection.db;

const customers = await db
  .collection("customers")
  .find({})
  .project({ email: 1 })
  .toArray();

const byEmail = new Map(
  customers.map((c) => [String(c.email || "").toLowerCase(), c._id])
);

// { customerId: null } missing aur null dono ko match karta hai
const unlinked = await db
  .collection("orders")
  .find({ customerId: null })
  .project({ orderNumber: 1, "customer.email": 1 })
  .toArray();

let fixable = 0;
let skipped = 0;
let updated = 0;

for (const order of unlinked) {
  const email = String(order.customer?.email || "").toLowerCase();
  const customerId = byEmail.get(email);

  if (!customerId) {
    skipped += 1;
    continue;
  }

  fixable += 1;

  if (APPLY) {
    const result = await db
      .collection("orders")
      .updateOne({ _id: order._id, customerId: null }, { $set: { customerId } });
    updated += result.modifiedCount;
  }
}

console.log(APPLY ? "MODE: APPLY" : "MODE: DRY RUN (kuch change nahi hua)");
console.log("unlinked orders:", unlinked.length);
console.log("link ho sakte hain:", fixable);
console.log("account nahi hai (skip):", skipped);
if (APPLY) console.log("updated:", updated);

await mongoose.disconnect();
