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

/* ── Order workflow rules ─────────────────────────────────────
 * Ek hi jagah par tay: kaunsa status kis status se aage ja sakta hai,
 * aur order + payment status ka kaunsa combination valid hai.
 * Ye rules admin form (client) aur admin API (server) dono use karte hain.
 */

// Sirf aage badhne ki ijazat. Cancelled aur Delivered final states hain.
export const ORDER_TRANSITIONS = {
  "Pending Payment": ["Processing", "Confirmed", "Cancelled"],
  Processing: ["Confirmed", "Ready for Delivery", "Shipped", "Cancelled"],
  Confirmed: ["Ready for Delivery", "Shipped", "Cancelled"],
  "Ready for Delivery": ["Shipped", "Cancelled"],
  Shipped: ["Delivered"],
  Delivered: [],
  Cancelled: [],
};

// Dropdown ke liye: current status + sirf allowed next statuses.
export function nextOrderStatuses(current) {
  const canonical = normalizeOrderStatus(current, "");
  if (!canonical) return [...ORDER_STATUSES];
  return [canonical, ...(ORDER_TRANSITIONS[canonical] || [])];
}

// Ek order record (create ya update) validate karo.
// Return: { ok, errors, warnings } — errors = block, warnings = confirm.
export function validateOrderRecord({ status, paymentStatus, existing = null }) {
  const errors = [];
  const warnings = [];

  const currentStatus = existing?.status
    ? normalizeOrderStatus(existing.status, "")
    : "";
  const currentPayment = existing?.paymentStatus
    ? normalizePaymentStatus(existing.paymentStatus, "")
    : "";

  // 1) Status sirf allowed direction me badle
  if (currentStatus && status !== currentStatus) {
    const allowed = ORDER_TRANSITIONS[currentStatus] || [];
    if (!allowed.includes(status)) {
      errors.push(
        `Status change from "${currentStatus}" to "${status}" is not allowed.`
      );
    }
  }

  // 2) Cancelled order kabhi Paid nahi ho sakta
  if (status === "Cancelled" && paymentStatus === "Paid") {
    errors.push(
      "A paid order cannot be cancelled. Please set the payment status to 'Refunded' first."
    );
  }

  // 3) Pending Payment ka matlab hai paisa abhi nahi aaya
  if (
    status === "Pending Payment" &&
    ["Paid", "Refunded"].includes(paymentStatus)
  ) {
    errors.push(
      "A 'Pending Payment' order cannot be marked as 'Paid'. Please update the order status to 'Processing' first."
    );
  }

  // 4) Refund sirf cancel hone ke baad
  if (paymentStatus === "Refunded" && status !== "Cancelled") {
    errors.push(
      "'Refunded' payment status can only be set on a Cancelled order."
    );
  }

  // 5) Refund sirf Paid payment ke baad
  if (
    paymentStatus === "Refunded" &&
    paymentStatus !== currentPayment &&
    currentPayment !== "Paid"
  ) {
    errors.push("'Refunded' can only be set after a 'Paid' payment.");
  }

  // 6) Refund final hai — wapas Paid/Pending nahi
  if (currentPayment === "Refunded" && paymentStatus !== "Refunded") {
    errors.push("A refunded payment cannot be changed back.");
  }

  // 7) Delivered + Pending → warning (COD cash confirm karein)
  if (
    status === "Delivered" &&
    paymentStatus === "Pending" &&
    currentStatus !== "Delivered"
  ) {
    warnings.push(
      "This order is being marked as Delivered but payment is still Pending. Did you collect the cash for COD? Please confirm."
    );
  }

  // 8) Paid set karne par confirmation
  if (paymentStatus === "Paid" && currentPayment !== "Paid") {
    warnings.push(
      "You are marking the payment as 'Paid'. Please confirm that the payment has actually been received."
    );
  }

  // 9) Cancel par stock/payment ka asar
  if (
    status === "Cancelled" &&
    currentStatus !== "Cancelled" &&
    ["Pending", "Failed", "Expired"].includes(paymentStatus)
  ) {
    warnings.push(
      "Cancelling this order will release the reserved stock and mark the payment as 'Cancelled'."
    );
  }

  return { ok: errors.length === 0, errors, warnings };
}
