import { formatPrice } from "@/lib/format";

const PINK = "#e8608a";
const DARK = "#0b0b0b";
const CARD = "#121212";
const LINE = "#2a2a2a";
const TEXT = "#f2f2f2";
const MUTED = "#9a9a9a";

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function money(value, settings) {
  return esc(
    formatPrice(value, settings.currency || "PKR", settings.locale || "en-US")
  );
}

export function orderConfirmationEmail(order, settings = {}, origin = "") {
  const site = String(
    settings.siteUrl || origin || process.env.SITE_URL || ""
  ).replace(/\/+$/, "");
  const storeName = settings.storeName || "Storelo";
  const support = settings.supportEmail || "support@storelo.com";
  const orderNo = order.orderNumber || "";
  const c = order.customer || {};
  const fullName = c.name || "Customer";
  const firstName = String(fullName).trim().split(/\s+/)[0] || "Customer";

  const date = order.date
    ? new Date(order.date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "";

  const items = Array.isArray(order.items) ? order.items : [];
  const subtotal = items.reduce((sum, item) => sum + Number(item.lineTotal || 0), 0);
  const total = Number(order.totalAmount ?? subtotal);
  const shipping = Math.max(0, total - subtotal);

  const address = [c.address, c.city, c.state, c.postalCode]
    .filter(Boolean)
    .map(esc)
    .join("<br>");

  const itemRows = items
    .map((item) => {
      return `
      <tr>
        <td style="padding:14px 0;border-bottom:1px solid ${LINE};font-family:Arial,Helvetica,sans-serif;">
          <div style="font-size:14px;font-weight:bold;color:${TEXT};">${esc(item.title)}</div>
          <div style="font-size:12px;color:${MUTED};padding-top:4px;">Qty: ${Number(item.quantity) || 1}</div>
        </td>
        <td width="60" align="center" valign="middle" style="padding:14px 0;border-bottom:1px solid ${LINE};font-family:Arial,Helvetica,sans-serif;font-size:13px;color:${TEXT};">
          ${Number(item.quantity) || 1}
        </td>
        <td width="110" align="right" valign="middle" style="padding:14px 0;border-bottom:1px solid ${LINE};font-family:Arial,Helvetica,sans-serif;font-size:13px;color:${TEXT};">
          ${money(item.lineTotal, settings)}
        </td>
      </tr>`;
    })
    .join("");

  const html = `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(storeName)} — Order Confirmed</title>
<style>
  @media (max-width:600px){
    .stack{display:block !important;width:100% !important;}
    .hide{display:none !important;}
    .p-24{padding:20px !important;}
  }
</style>
</head>
<body style="margin:0;padding:0;background:${DARK};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
    Your order ${esc(orderNo)} is confirmed — thank you for shopping with ${esc(storeName)}.
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${DARK}">
    <tr>
      <td align="center" style="padding:24px 12px;">

        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:#0f0f0f;border:1px solid #222;">

          <tr>
            <td bgcolor="${CARD}" style="padding:12px 20px;font-family:Arial,Helvetica,sans-serif;font-size:11px;color:${MUTED};">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="left">Free shipping on all orders</td>
                  <td align="right" class="hide">Need help? ${esc(support)}</td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td align="center" style="padding:28px 20px 18px;border-bottom:1px solid ${LINE};">
              <div style="font-family:Georgia,'Times New Roman',serif;font-size:34px;letter-spacing:8px;color:${TEXT};">${esc(storeName.toUpperCase())}</div>
              <div style="font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:4px;color:${MUTED};padding-top:6px;">FASHION FOR EVERY YOU</div>
              <div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:2px;color:${MUTED};padding-top:18px;">
                <a href="${site}/#products" style="color:${MUTED};text-decoration:none;">NEW ARRIVALS</a>
                &nbsp;&nbsp;·&nbsp;&nbsp;
                <a href="${site}/#products" style="color:${MUTED};text-decoration:none;">WOMEN</a>
                &nbsp;&nbsp;·&nbsp;&nbsp;
                <a href="${site}/#products" style="color:${MUTED};text-decoration:none;">MEN</a>
                &nbsp;&nbsp;·&nbsp;&nbsp;
                <a href="${site}/#products" style="color:${MUTED};text-decoration:none;">ACCESSORIES</a>
                &nbsp;&nbsp;·&nbsp;&nbsp;
                <a href="${site}/#products" style="color:${PINK};text-decoration:none;">SALE</a>
              </div>
            </td>
          </tr>

          <tr>
            <td class="p-24" style="padding:28px 24px;background:${CARD};border-bottom:1px solid ${LINE};">
              <div style="font-family:Arial,Helvetica,sans-serif;">
                <div style="width:38px;height:38px;border:1px solid ${PINK};border-radius:50%;color:${PINK};font-size:18px;line-height:38px;text-align:center;">&#10003;</div>
                <div style="font-size:15px;color:${PINK};padding-top:14px;">Thank You, ${esc(firstName)}!</div>
                <div style="font-size:26px;font-weight:bold;color:#fff;padding-top:6px;letter-spacing:0.5px;">YOUR ORDER IS CONFIRMED!</div>
                <div style="font-size:13px;line-height:21px;color:${MUTED};padding-top:12px;max-width:360px;">
                  We've received your order and it's now being processed.
                  You will receive another email once your order has been shipped.
                </div>
                <div style="padding-top:20px;">
                  <a href="${site}/account/orders" style="display:inline-block;background:${PINK};color:#fff;font-size:11px;font-weight:bold;letter-spacing:1.5px;text-decoration:none;padding:13px 26px;border-radius:3px;">
                    VIEW ORDER STATUS &nbsp;&#8594;
                  </a>
                </div>
              </div>
            </td>
          </tr>

          <tr>
            <td style="padding:0;border-bottom:1px solid ${LINE};">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td class="stack" width="25%" align="center" style="padding:18px 8px;border-right:1px solid ${LINE};font-family:Arial,Helvetica,sans-serif;">
                    <div style="font-size:16px;color:${PINK};">&#128230;</div>
                    <div style="font-size:9px;letter-spacing:1px;color:${MUTED};padding-top:8px;">ORDER NUMBER</div>
                    <div style="font-size:11px;color:${PINK};padding-top:4px;">#${esc(orderNo)}</div>
                  </td>
                  <td class="stack" width="25%" align="center" style="padding:18px 8px;border-right:1px solid ${LINE};font-family:Arial,Helvetica,sans-serif;">
                    <div style="font-size:16px;color:${PINK};">&#128197;</div>
                    <div style="font-size:9px;letter-spacing:1px;color:${MUTED};padding-top:8px;">ORDER DATE</div>
                    <div style="font-size:11px;color:${TEXT};padding-top:4px;">${esc(date)}</div>
                  </td>
                  <td class="stack" width="25%" align="center" style="padding:18px 8px;border-right:1px solid ${LINE};font-family:Arial,Helvetica,sans-serif;">
                    <div style="font-size:16px;color:${PINK};">&#128179;</div>
                    <div style="font-size:9px;letter-spacing:1px;color:${MUTED};padding-top:8px;">PAYMENT METHOD</div>
                    <div style="font-size:11px;color:${TEXT};padding-top:4px;">${esc(order.paymentMethod || "Cash on Delivery")}</div>
                  </td>
                  <td class="stack" width="25%" align="center" style="padding:18px 8px;font-family:Arial,Helvetica,sans-serif;">
                    <div style="font-size:16px;color:${PINK};">&#128666;</div>
                    <div style="font-size:9px;letter-spacing:1px;color:${MUTED};padding-top:8px;">SHIPPING METHOD</div>
                    <div style="font-size:11px;color:${TEXT};padding-top:4px;">Standard Shipping</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td class="p-24" style="padding:24px;">
              <div style="font-family:Arial,Helvetica,sans-serif;font-size:13px;font-weight:bold;letter-spacing:1.5px;color:${TEXT};padding-bottom:10px;">ORDER SUMMARY</div>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="font-family:Arial,Helvetica,sans-serif;font-size:9px;letter-spacing:1px;color:${MUTED};padding:10px 0;border-bottom:1px solid ${LINE};">PRODUCT</td>
                  <td width="60" align="center" style="font-family:Arial,Helvetica,sans-serif;font-size:9px;letter-spacing:1px;color:${MUTED};padding:10px 0;border-bottom:1px solid ${LINE};">QTY</td>
                  <td width="110" align="right" style="font-family:Arial,Helvetica,sans-serif;font-size:9px;letter-spacing:1px;color:${MUTED};padding:10px 0;border-bottom:1px solid ${LINE};">PRICE</td>
                </tr>
                ${itemRows}
                <tr>
                  <td colspan="2" align="right" style="font-family:Arial,Helvetica,sans-serif;font-size:12px;color:${MUTED};padding:12px 0 4px;">Subtotal</td>
                  <td align="right" style="font-family:Arial,Helvetica,sans-serif;font-size:12px;color:${TEXT};padding:12px 0 4px;">${money(subtotal, settings)}</td>
                </tr>
                <tr>
                  <td colspan="2" align="right" style="font-family:Arial,Helvetica,sans-serif;font-size:12px;color:${MUTED};padding:4px 0;">Shipping</td>
                  <td align="right" style="font-family:Arial,Helvetica,sans-serif;font-size:12px;color:${TEXT};padding:4px 0;">${shipping > 0 ? money(shipping, settings) : "Free"}</td>
                </tr>
                <tr>
                  <td colspan="2" align="right" style="font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:bold;color:${TEXT};padding:14px 0 0;border-top:1px solid ${LINE};">TOTAL AMOUNT</td>
                  <td align="right" style="font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:bold;color:${PINK};padding:14px 0 0;border-top:1px solid ${LINE};">${money(total, settings)}</td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td class="p-24" style="padding:0 24px 24px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td class="stack" width="50%" valign="top" style="border:1px solid ${LINE};padding:16px;font-family:Arial,Helvetica,sans-serif;">
                    <div style="font-size:9px;letter-spacing:1px;color:${PINK};">SHIPPING ADDRESS</div>
                    <div style="font-size:12px;color:${TEXT};font-weight:bold;padding-top:8px;">${esc(fullName)}</div>
                    <div style="font-size:12px;line-height:19px;color:${MUTED};padding-top:4px;">${address || "&mdash;"}</div>
                    ${c.phone ? `<div style="font-size:12px;color:${MUTED};padding-top:6px;">${esc(c.phone)}</div>` : ""}
                  </td>
                  <td class="hide" width="12"></td>
                  <td class="stack" width="50%" valign="top" style="border:1px solid ${LINE};padding:16px;font-family:Arial,Helvetica,sans-serif;">
                    <div style="font-size:9px;letter-spacing:1px;color:${PINK};">WHAT'S NEXT?</div>
                    <div style="font-size:12px;line-height:19px;color:${MUTED};padding-top:8px;">
                      We are preparing your order with care. You'll receive another email with tracking details once your order is shipped.
                    </div>
                    <div style="padding-top:14px;">
                      <a href="${site}/account/orders" style="display:inline-block;border:1px solid ${PINK};color:${PINK};font-size:10px;letter-spacing:1.5px;text-decoration:none;padding:10px 18px;border-radius:3px;">
                        TRACK YOUR ORDER &nbsp;&#8594;
                      </a>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td align="center" style="padding:18px 12px;border-top:1px solid ${LINE};border-bottom:1px solid ${LINE};font-family:Arial,Helvetica,sans-serif;font-size:12px;color:${TEXT};">
              Premium Quality &nbsp;&bull;&nbsp; Easy Returns &nbsp;&bull;&nbsp; Secure Payment &nbsp;&bull;&nbsp; 24/7 Support
            </td>
          </tr>

          <tr>
            <td style="padding:24px;font-family:Arial,Helvetica,sans-serif;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td class="stack" width="40%" valign="top">
                    <div style="font-family:Georgia,serif;font-size:20px;letter-spacing:4px;color:${TEXT};">${esc(storeName.toUpperCase())}</div>
                    <div style="font-size:8px;letter-spacing:2px;color:${MUTED};padding-top:4px;">FASHION FOR EVERY YOU</div>
                  </td>
                  <td class="stack" width="20%" valign="top" style="font-size:10px;line-height:18px;">
                    <div style="color:${TEXT};font-weight:bold;padding-bottom:4px;">SHOP</div>
                    <a href="${site}/#products" style="color:${MUTED};text-decoration:none;">New Arrivals</a><br>
                    <a href="${site}/#products" style="color:${MUTED};text-decoration:none;">Women</a><br>
                    <a href="${site}/#products" style="color:${MUTED};text-decoration:none;">Men</a>
                  </td>
                  <td class="stack" width="20%" valign="top" style="font-size:10px;line-height:18px;">
                    <div style="color:${TEXT};font-weight:bold;padding-bottom:4px;">CUSTOMER CARE</div>
                    <a href="${site}/messages" style="color:${MUTED};text-decoration:none;">Contact Us</a><br>
                    <a href="${site}/account/orders" style="color:${MUTED};text-decoration:none;">My Orders</a><br>
                    <a href="${site}/account/addresses" style="color:${MUTED};text-decoration:none;">Addresses</a>
                  </td>
                  <td class="stack" width="20%" valign="top" style="font-size:10px;line-height:18px;">
                    <div style="color:${TEXT};font-weight:bold;padding-bottom:4px;">CONTACT US</div>
                    <a href="mailto:${esc(support)}" style="color:${MUTED};text-decoration:none;">${esc(support)}</a>
                    ${c.phone ? `<br><span style="color:${MUTED};">${esc(c.phone)}</span>` : ""}
                  </td>
                </tr>
              </table>
              <div style="text-align:center;font-size:10px;color:${MUTED};padding-top:22px;border-top:1px solid ${LINE};margin-top:18px;">
                &copy; ${new Date().getFullYear()} ${esc(storeName)}. All rights reserved.
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    `Thank you, ${firstName}!`,
    `Your order ${orderNo} is confirmed.`,
    "",
    ...items.map(
      (item) =>
        `- ${item.title} x${Number(item.quantity) || 1} = ${formatPrice(
          item.lineTotal,
          settings.currency || "PKR",
          settings.locale || "en-US"
        )}`
    ),
    "",
    `Total: ${formatPrice(
      total,
      settings.currency || "PKR",
      settings.locale || "en-US"
    )}`,
    `Payment: ${order.paymentMethod || "Cash on Delivery"}`,
    "",
    `Track your order: ${site}/account/orders`,
  ].join("\n");

  return {
    subject: `Order confirmed — ${orderNo}`,
    text,
    html,
  };
}
