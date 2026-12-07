import { NextResponse, connection } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";

import Order from "@/lib/models/Order";
import Payment from "@/lib/models/Payment";
import Customer from "@/lib/models/Customer";
import Cart from "@/lib/models/Cart";
import Product from "@/lib/models/Product";
import Counter from "@/lib/models/Counter";
import Address from "@/lib/models/Address";

import { holdItem } from "@/lib/stock";
import { HOLD_MS, releaseExpiredPayments } from "@/lib/payments";
import {
  releaseExpiredReservations,
  cancelCartReservation,
} from "@/lib/reserve";
import { getSettings } from "@/lib/settings";
import { getStockState } from "@/lib/product";
import { isValidEmail } from "@/lib/email";
import { toDTO } from "@/lib/repo/serialize";
import { getCustomerSession } from "@/lib/customerAuth";
import { sendOrderConfirmationEmail } from "@/lib/mailer";

const COOKIE_NAME = "cart_id";

const METHOD_MAP = {
  cod: "Cash on Delivery",
  card: "Credit Card",
  easypaisa: "Easypaisa",
  jazzcash: "JazzCash",
};

function clean(value, max = 200) {
  return String(value ?? "").trim().slice(0, max);
}

function unitsLeftMessage(count) {
  return count === 1
    ? "Only 1 unit is currently in stock."
    : `Only ${count} units are currently in stock.`;
}

// Checkout ke andar hone wali "expected" failures
function fail(code, message, extra = {}, status = 409) {
  const error = new Error(message);
  error.code = code;
  error.status = status;
  error.extra = extra;
  throw error; // transaction abort ho jayegi
}

function initialAvatar(name) {
  const initials = String(name || "")
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return initials || "CU";
}

export async function POST(request) {
  await connection();

  // 1) Expired holds/payments pehle clear karo (checkout ko block na karein)
  try {
    await releaseExpiredReservations();
    await releaseExpiredPayments();
  } catch (error) {
    console.error("Checkout cleanup failed:", error.message);
  }

  // 2) Body + validation
  const body = await request.json().catch(() => null);

  if (!body) {
    return NextResponse.json(
      { error: "INVALID_BODY", message: "Invalid request body." },
      { status: 400 }
    );
  }

  const customerSession = await getCustomerSession();
  if (!customerSession) {
    return NextResponse.json(
      { error: "AUTH_REQUIRED", message: "Please sign in to place your order." },
      { status: 401 }
    );
  }

  const name = clean(body.name, 120);
  const email = customerSession.email;
  const phone = clean(body.phone, 40);
  const address = clean(body.address, 500);
  const city = clean(body.city, 120);
  const state = clean(body.state, 120);
  const postalCode = clean(body.postalCode, 20);

  const checkoutKey = clean(body.checkoutKey, 100);
  const paymentMethod =
    METHOD_MAP[clean(body.paymentMethod, 40).toLowerCase()] ||
    "Cash on Delivery";
  const isCod = paymentMethod === "Cash on Delivery";

  const buyNowItem = body.buyNowItem;
  const isBuyNow = Boolean(buyNowItem?.productId);
  const selectedProductIds = Array.isArray(body.selectedProductIds)
    ? body.selectedProductIds.map(String)
    : null;

  if (!checkoutKey) {
    return NextResponse.json(
      {
        error: "CHECKOUT_KEY_MISSING",
        message: "Your session has expired. Please refresh the page and try again.",
      },
      { status: 400 }
    );
  }

  if (!name || !email || !address) {
    return NextResponse.json(
      {
        error: "MISSING_REQUIRED_FIELDS",
        message: "Name, email address, and shipping address are required.",
      },
      { status: 400 }
    );
  }

  if (!isValidEmail(email)) {
    return NextResponse.json(
      { error: "INVALID_EMAIL", message: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  if (!phone || phone.trim().length < 10) {
    return NextResponse.json(
      { error: "INVALID_PHONE", message: "Please enter a valid phone number." },
      { status: 400 }
    );
  }

  if (!city || !state) {
    return NextResponse.json(
      {
        error: "MISSING_LOCATION",
        message: "City and state/province are required.",
      },
      { status: 400 }
    );
  }

  // ── Account info guard: checkout info = My Account (live DB) ──
  const normText = (v) =>
    String(v ?? "").replace(/\s+/g, " ").trim().toLowerCase();
  const normPhone = (v) =>
    String(v ?? "").replace(/\D/g, "").slice(-10); // +92 / 0 format ignore

  const accountName = [
    customerSession.name?.firstname,
    customerSession.name?.lastname,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
  const accountPhone = String(customerSession.phone || "").trim();

  if (!accountName || !accountPhone) {
    return NextResponse.json(
      {
        error: "PROFILE_INCOMPLETE",
        message:
          "Please complete your profile (name and phone number) under My Account → Personal Information before placing an order.",
        redirectTo: "/account/profile",
      },
      { status: 409 }
    );
  }

  if (normText(name) !== normText(accountName)) {
    return NextResponse.json(
      {
        error: "PROFILE_NAME_MISMATCH",
        message: `The name entered does not match your account name (${accountName}). Please use the name saved in My Account.`,
      },
      { status: 409 }
    );
  }

  if (normPhone(phone) !== normPhone(accountPhone)) {
    return NextResponse.json(
      {
        error: "PROFILE_PHONE_MISMATCH",
        message: `The phone number entered does not match your account number (${accountPhone}). Please use the number saved in My Account.`,
      },
      { status: 409 }
    );
  }

  // Address: selected saved address hi hona chahiye
  const addressId = clean(body.addressId, 40);
  const savedAddress = mongoose.isValidObjectId(addressId)
    ? await Address.findOne({
        _id: addressId,
        customerId: customerSession._id,
      }).lean()
    : null;

  if (!savedAddress) {
    return NextResponse.json(
      {
        error: "ADDRESS_REQUIRED",
        message:
          "Please save a shipping address under My Account → Addresses, then select it at checkout.",
        redirectTo: "/account/addresses",
      },
      { status: 409 }
    );
  }

  const addressOk =
    normText(address) === normText(savedAddress.street) &&
    normText(city) === normText(savedAddress.city) &&
    normText(state) === normText(savedAddress.state);

  if (!addressOk) {
    return NextResponse.json(
      {
        error: "ADDRESS_MISMATCH",
        message:
          "The shipping address does not match your saved address. Please use an address saved under My Account → Addresses.",
      },
      { status: 409 }
    );
  }

  // 3) Cart cookie (purani UUID cookie → naya cart, is liye CART_EMPTY)
  const cartId = (await cookies()).get(COOKIE_NAME)?.value;

  if (!cartId || !mongoose.isValidObjectId(cartId)) {
    return NextResponse.json(
      { error: "CART_EMPTY", message: "Your cart is empty." },
      { status: 400 }
    );
  }

  const settings = await getSettings();

  // Buy-now: cart ki purani reservation release karo (double deduction se bacho)
  if (isBuyNow) {
    await cancelCartReservation(cartId).catch((error) =>
      console.error("Buy-now reservation cancel failed:", error.message)
    );
  }

  // 4) Transaction
  const session = await mongoose.startSession();
  let payload = null;
  let isExisting = false;

  try {
    await session.withTransaction(async () => {
      // 4.1 Idempotency: same checkoutKey dobara aaya?
      const existing = await Order.findOne({ checkoutKey })
        .session(session)
        .lean();

      if (existing) {
        const existingPayment = existing.paymentId
          ? await Payment.findById(existing.paymentId).session(session).lean()
          : null;

        const dto = toDTO(existing);
        payload = existingPayment
          ? { ...dto, payment: toDTO(existingPayment) }
          : dto;
        isExisting = true;
        return;
      }

      // 4.2 Cart (transaction ke andar padho)
      const cart = await Cart.findById(cartId).session(session).lean();

      if (!cart || !Array.isArray(cart.items) || cart.items.length === 0) {
        fail("CART_EMPTY", "Your cart is empty.", {}, 400);
      }

      // Buy-now = sirf woh item; warna selected items; warna poora cart
      const requestedItems = isBuyNow
        ? [
            {
              productId: String(buyNowItem.productId),
              quantity: Math.max(
                1,
                Math.floor(Number(buyNowItem.quantity) || 1)
              ),
            },
          ]
        : selectedProductIds?.length
          ? cart.items
              .filter((item) =>
                selectedProductIds.includes(String(item.productId))
              )
              .map((item) => ({
                productId: String(item.productId),
                quantity: Number(item.quantity) || 1,
              }))
          : cart.items.map((item) => ({
              productId: String(item.productId),
              quantity: Number(item.quantity) || 1,
            }));

      if (requestedItems.length === 0) {
        fail("CART_EMPTY", "Your cart is empty.", {}, 400);
      }

      // 4.3 Reservation cart se match karti hai? (buy-now me reservation nahi)
      const reservation = isBuyNow ? null : cart.reservation || null;

      if (reservation) {
        const same =
          reservation.items.length === requestedItems.length &&
          requestedItems.every((item) => {
            const reserved = reservation.items.find(
              (entry) => String(entry.productId) === item.productId
            );
            return reserved && reserved.quantity === item.quantity;
          });

        if (!same) {
          fail(
            "RESERVATION_MISMATCH",
            "Your cart has been updated. Please refresh the checkout page to review your order.",
            {},
            409
          );
        }
      }

      // 4.4 Order number (atomic counter)
      const counter = await Counter.findOneAndUpdate(
        { _id: "order" },
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: "after", session }
      ).lean();

      const orderNumber = `${settings.orderPrefix || "STL"}-${String(
        counter.seq
      ).padStart(6, "0")}`;

      // 4.5 Stock hold + order items snapshot
      const orderItems = [];
      let subtotal = 0;

      for (const item of requestedItems) {
        const product = await Product.findOne({
          _id: item.productId,
          deletedAt: null,
        })
          .session(session)
          .lean();

        if (!product) {
          fail(
            "PRODUCT_NOT_FOUND",
            "One or more items in your cart are no longer available. Please remove them and try again.",
            { productId: item.productId },
            409
          );
        }

        const stockState = getStockState(product, settings);
        const reservedEntry = reservation?.items?.find(
          (entry) => String(entry.productId) === item.productId
        );

        let isPreorder = false;
        let isBackorder = false;

        if (reservation) {
          // Stock pehle hi kam ho chuka hai — sirf flags chahiye
          isPreorder = product.status === "preorder";
          isBackorder = reservedEntry
            ? reservedEntry.held === false && !isPreorder
            : false;
        } else {
          if (!stockState.canAddToCart) {
            fail(
              stockState.state.toUpperCase(),
              stockState.message,
              { productId: item.productId },
              409
            );
          }

          isPreorder = Boolean(stockState.isPreorder);
          isBackorder = Boolean(stockState.isBackorder);
        }

        const special = isPreorder || isBackorder;

        // Atomic hold (preorder/backorder ka stock hold nahi hota)
        if (!reservation && !special) {
          const available = Number(stockState.stock);

          if (!Number.isFinite(available) || item.quantity > available) {
            fail(
              "STOCK_LIMIT",
              unitsLeftMessage(Number.isFinite(available) ? available : 0),
              { productId: item.productId, available },
              409
            );
          }

          const held = await holdItem(item.productId, item.quantity, session);

          if (!held) {
            const fresh = await Product.findById(item.productId)
              .session(session)
              .lean();
            const left = fresh ? Math.max(0, Number(fresh.stock) || 0) : 0;

            fail(
              "STOCK_LIMIT",
              unitsLeftMessage(left),
              { productId: item.productId, available: left },
              409
            );
          }
        }

        const price = Number(product.price) || 0;
        subtotal += price * item.quantity;

        orderItems.push({
          productId: product._id,
          title: product.title,
          price,
          image: product.image,
          quantity: item.quantity,
          lineTotal: price * item.quantity,
          isPreorder,
          isBackorder,
        });
      }

      // 4.7 Order
      const [order] = await Order.create(
        [
          {
            checkoutKey,
            orderNumber,
            date: new Date(),
            customerId: customerSession._id,
            customer: {
              name,
              email,
              phone,
              address,
              city,
              state,
              postalCode,
              avatar: initialAvatar(name),
            },
            items: orderItems,
            itemsCount: orderItems.reduce(
              (sum, item) => sum + item.quantity,
              0
            ),
            itemsSummary: orderItems
              .map((item) => `${item.title} x${item.quantity}`)
              .join(", "),
            totalAmount: subtotal,
            status: isCod ? "Processing" : "Pending Payment",
            paymentMethod,
            paymentStatus: "Pending",
            // Reservation ne stock pehle hi hold kiya hua hai
            stockState: isCod ? "committed" : "held",
            hasPreorder: orderItems.some((item) => item.isPreorder),
            hasBackorder: orderItems.some((item) => item.isBackorder),
          },
        ],
        { session }
      );

      // 4.8 Online payment (stock "held" rahega)
      let payment = null;

      if (!isCod) {
        [payment] = await Payment.create(
          [
            {
              orderId: order._id,
              provider: "mock",
              providerPaymentId: "mock_" + crypto.randomUUID(),
              amount: subtotal,
              currency: settings.currency || "PKR",
              status: "pending",
              expiresAt: new Date(Date.now() + HOLD_MS),
            },
          ],
          { session }
        );

        order.paymentId = payment._id;
        order.reservationExpiresAt = payment.expiresAt;
        await order.save({ session });
      }

      // 4.9 Cart cleanup (purchased items nikaalo, reservation hatao)
      const pullIds = isBuyNow
        ? [String(buyNowItem.productId)]
        : selectedProductIds?.length
          ? selectedProductIds.filter((id) => mongoose.isValidObjectId(id))
          : null;

      const cartUpdate = { $unset: { reservation: "" } };

      if (pullIds?.length) {
        cartUpdate.$pull = { items: { productId: { $in: pullIds } } };
      } else {
        cartUpdate.$set = { items: [] };
      }

      await Cart.updateOne({ _id: cartId }, cartUpdate, { session });

      // 4.10 Response (client orderNumber/customer/hasPreorder padhta hai)
      const orderDto = toDTO(order.toObject());

      payload = payment
        ? { ...orderDto, payment: toDTO(payment.toObject()) }
        : orderDto;
    });
  } catch (error) {
    // Same checkoutKey ki race → doosri request jeet gayi, usi ka order do
    if (error?.code === 11000) {
      const existing = await Order.findOne({ checkoutKey })
        .lean()
        .catch(() => null);

      if (existing) {
        return NextResponse.json(toDTO(existing), { status: 200 });
      }
    }

    const needsReplicaSet = String(error?.message || "").includes(
      "Transaction numbers are only allowed"
    );

    console.error(
      "CHECKOUT FAILED:",
      error?.code || "",
      error?.message || error
    );

    return NextResponse.json(
      {
        error: needsReplicaSet
          ? "REPLICA_SET_REQUIRED"
          : error?.code || "CHECKOUT_FAILED",
        message: needsReplicaSet
          ? "Order processing is temporarily unavailable due to a server configuration issue. Please contact support."
          : error?.status
            ? error.message
            : "We were unable to place your order. No payment was taken and your stock was not affected. Please try again.",
        ...(error?.extra || {}),
      },
      { status: error?.status || 500 }
    );
  } finally {
    await session.endSession();
  }

  if (!payload) {
    return NextResponse.json(
      {
        error: "CHECKOUT_FAILED",
        message: "We were unable to place your order. Please try again.",
      },
      { status: 500 }
    );
  }

  // Naye order par customer ko confirmation email (retry par dobara nahi)
  if (!isExisting&& isCod) {
    try {
      const origin =
        request.headers.get("origin") || new URL(request.url).origin;
      const sent = await sendOrderConfirmationEmail(payload, settings, origin);
      if (!sent.ok) {
        console.error("Order confirmation email failed:", sent.error);
      }
    } catch (error) {
      console.error("Order confirmation email error:", error.message);
    }
  }

  return NextResponse.json(payload, { status: isExisting ? 200 : 201 });
}