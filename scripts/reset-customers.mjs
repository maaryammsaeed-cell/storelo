// scripts/reset-customers.mjs
// Saare customers delete karta hai (fresh start ke liye).
//
// Orders ke andar customer ka snapshot (name/email) safe rehta hai,
// sirf `customerId` link hata diya jata hai — taake baad me naya account
// banane par `npm run reconcile:customers` email se dobara jod sake.
//
// Chalane ka tareeqa:
//   npm run reset:customers          → pehle count dikha kar "yes" poochta hai
//   npm run reset:customers -- --yes → bina poochhe delete
//   npm run reset:customers -- --dry → sirf count, kuch delete nahi

import mongoose from "mongoose";
import readline from "node:readline/promises";

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI missing (.env.local check karo).");
  process.exit(1);
}

const DRY = process.argv.includes("--dry");
const YES = process.argv.includes("--yes");

await mongoose.connect(uri);

const db = mongoose.connection.db;
const customers = db.collection("customers");
const orders = db.collection("orders");
const pendingSignups = db.collection("pendingsignups");
const otps = db.collection("otps");

const customerCount = await customers.countDocuments();
const linkedOrders = await orders.countDocuments({
  customerId: { $exists: true, $ne: null },
});

console.log(`Customers: ${customerCount}`);
console.log(`Orders with customerId: ${linkedOrders}`);

if (DRY) {
  console.log("DRY RUN — kuch delete nahi hua.");
  await mongoose.disconnect();
  process.exit(0);
}

if (customerCount === 0) {
  console.log("Customers pehle se khali hain.");
  await mongoose.disconnect();
  process.exit(0);
}

if (!YES) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const answer = await rl.question(
    `Pakka ${customerCount} customers delete karein? (yes/no): `
  );
  rl.close();

  if (answer.trim().toLowerCase() !== "yes") {
    console.log("Cancel kar diya.");
    await mongoose.disconnect();
    process.exit(0);
  }
}

const orderUpdate = await orders.updateMany(
  { customerId: { $exists: true, $ne: null } },
  { $unset: { customerId: "" } }
);

const customerDelete = await customers.deleteMany({});
const pendingDelete = await pendingSignups.deleteMany({});
const otpDelete = await otps.deleteMany({});

console.log(`Orders ka customerId hataya: ${orderUpdate.modifiedCount}`);
console.log(`Customers delete: ${customerDelete.deletedCount}`);
console.log(`PendingSignup delete: ${pendingDelete.deletedCount}`);
console.log(`Otp delete: ${otpDelete.deletedCount}`);
console.log("");
console.log("Ab signup karein → OTP verify → naya account ban jayega.");
console.log(
  "Purane orders history me chahiye to signup ke baad: npm run reconcile:customers"
);

await mongoose.disconnect();
