// Order ki canonical values — model enum, admin form aur API sab yahi use karte hain.
// Purane / lowercase values ko normalize karne ke liye aliases bhi rakhe gaye hain.

export const ORDER_STATUSES = [
  "Pending Payment",
  "Processing",
  "Confirmed",
  "Ready for Delivery",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export const PAYMENT_STATUSES = [
  "Pending",
  "Paid",
  "Failed",
  "Cancelled",
  "Expired",
  "Refunded",
];

export const PAYMENT_METHODS = [
  "Cash on Delivery",
  "Credit Card",
  "Credit Card (Visa)",
  "Credit Card (Mastercard)",
  "Easypaisa",
  "JazzCash",
  "Apple Pay",
  "PayPal",
];

// normalized key → canonical value
const ORDER_STATUS_ALIASES = {
  pending: "Pending Payment",
  "pending payment": "Pending Payment",
  pendingpayment: "Pending Payment",
  processing: "Processing",
  confirmed: "Confirmed",
  "ready for delivery": "Ready for Delivery",
  "ready-for-delivery": "Ready for Delivery",
  readyfordelivery: "Ready for Delivery",
  "on the way": "Shipped",
  "on-the-way": "Shipped",
  ontheway: "Shipped",
  shipped: "Shipped",
  "out for delivery": "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  canceled: "Cancelled",
};

const PAYMENT_STATUS_ALIASES = {
  pending: "Pending",
  "pending payment": "Pending",
  confirmed: "Paid",
  paid: "Paid",
  completed: "Paid",
  success: "Paid",
  failed: "Failed",
  cancelled: "Cancelled",
  canceled: "Cancelled",
  expired: "Expired",
  refunded: "Refunded",
};

const PAYMENT_METHOD_ALIASES = {
  cash: "Cash on Delivery",
  cod: "Cash on Delivery",
  "cash on delivery": "Cash on Delivery",
  "credit card": "Credit Card",
  "credit / debit card": "Credit Card",
  "credit/debit card": "Credit Card",
  "debit card": "Credit Card",
  card: "Credit Card",
  "credit card (visa)": "Credit Card (Visa)",
  visa: "Credit Card (Visa)",
  "credit card (mastercard)": "Credit Card (Mastercard)",
  mastercard: "Credit Card (Mastercard)",
  easypaisa: "Easypaisa",
  "easy paisa": "Easypaisa",
  jazzcash: "JazzCash",
  "jazz cash": "JazzCash",
  "apple pay": "Apple Pay",
  applepay: "Apple Pay",
  paypal: "PayPal",
};

function normalizeAgainst(value, allowed, aliases, fallback) {
  const raw = String(value ?? "").trim();
  if (!raw) return fallback;

  // exact canonical match pehle
  const exact = allowed.find((item) => item.toLowerCase() === raw.toLowerCase());
  if (exact) return exact;

  const alias = aliases[raw.toLowerCase()];
  if (alias) return alias;

  return fallback;
}

export function normalizeOrderStatus(value, fallback = "Processing") {
  return normalizeAgainst(value, ORDER_STATUSES, ORDER_STATUS_ALIASES, fallback);
}

export function normalizePaymentStatus(value, fallback = "Pending") {
  return normalizeAgainst(value, PAYMENT_STATUSES, PAYMENT_STATUS_ALIASES, fallback);
}

export function normalizePaymentMethod(value, fallback = "Cash on Delivery") {
  return normalizeAgainst(value, PAYMENT_METHODS, PAYMENT_METHOD_ALIASES, fallback);
}
