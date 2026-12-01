const PINK = "#f29bb5";
const DARK = "#0a0a0a";
const CARD = "#1b1b1b";
const CODE_BG = "#2b2b2b";
const TEXT = "#f5efe6";
const MUTED = "#d8d2c8";
const LINE = "#333333";
const SUPPORT = "support@storelo.com";

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function otpEmail({ code, name = "", purpose = "signup", site = "" }) {
  const isReset = purpose === "reset";
  const firstName = String(name).trim().split(/\s+/)[0] || "";

  const heading = isReset ? "RESET YOUR PASSWORD!" : "YOUR OTP IS HERE!";
  const intro = isReset
    ? "Please use the one-time password (OTP) below to reset your password."
    : "Please use the one-time password (OTP) below to verify your account and activate it.";

  const buttonText = isReset ? "Go To Reset Page" : "Go To Verification Page";
  const buttonUrl = isReset
    ? `${site}/forgot-password`
    : `${site}/verify-email?email=${encodeURIComponent(name ? "" : "")}`;

  const subject = isReset
    ? "Reset your Storelo password"
    : "Verify your Storelo email";

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:${DARK};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${DARK}">
    <tr>
      <td align="center" style="padding:32px 12px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background:${CARD};">

          <tr>
            <td align="center" style="padding:36px 24px 10px;">
              <div style="font-family:Georgia,'Times New Roman',serif;font-size:38px;letter-spacing:10px;color:${TEXT};">STORELO</div>
              <div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:5px;color:#cfc7bb;padding-top:8px;">FASHION FOR EVERY YOU</div>
            </td>
          </tr>

          <tr>
            <td align="center" style="padding:26px 24px 0;font-family:Arial,Helvetica,sans-serif;">
              <div style="font-size:18px;color:${MUTED};">Security Verification</div>
              <div style="font-size:18px;color:${PINK};padding-top:4px;">Hello${firstName ? `, ${esc(firstName)}` : ""}!</div>
              <div style="font-size:34px;font-weight:bold;color:#fff;padding-top:26px;letter-spacing:1px;">${heading}</div>
              <div style="font-size:15px;line-height:24px;color:${MUTED};padding-top:14px;max-width:460px;">${intro}</div>
            </td>
          </tr>

          <tr>
            <td align="center" style="padding:24px;">
              <div style="background:${CODE_BG};border-radius:6px;padding:22px 12px;font-family:Arial,Helvetica,sans-serif;font-size:44px;font-weight:bold;letter-spacing:12px;color:${PINK};text-align:center;">${esc(code)}</div>
              <div style="font-size:14px;line-height:22px;color:${MUTED};padding-top:18px;font-family:Arial,Helvetica,sans-serif;">
                This OTP is valid for the next <strong>5 minutes</strong>.<br>
                Please do not share this code with anyone.
              </div>
              <div style="padding-top:22px;">
                <a href="${buttonUrl}" style="display:inline-block;background:${PINK};color:#1b1b1b;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:bold;text-decoration:none;padding:14px 26px;border-radius:6px;">
                  ${buttonText} &nbsp;&#8594;
                </a>
              </div>
            </td>
          </tr>

          <tr><td style="padding:0 24px;"><div style="border-top:1px solid ${LINE};"></div></td></tr>

          <tr>
            <td align="center" style="padding:18px 24px 0;font-family:Arial,Helvetica,sans-serif;font-size:13px;color:${MUTED};">
              If you didn't request this verification code, please ignore this email.
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:10px 24px 26px;font-family:Arial,Helvetica,sans-serif;font-size:13px;color:${MUTED};">
              Need help? <a href="mailto:${SUPPORT}" style="color:${PINK};text-decoration:underline;">Contact support</a>
            </td>
          </tr>

          <tr>
            <td bgcolor="#0f0f0f" align="center" style="padding:28px 24px;font-family:Arial,Helvetica,sans-serif;">
              <div style="font-family:Georgia,serif;font-size:24px;letter-spacing:6px;color:${TEXT};">STORELO</div>
              <div style="font-size:12px;color:${MUTED};padding-top:12px;">
                <a href="${site}/#products" style="color:${MUTED};text-decoration:none;">Shop</a>
                &nbsp;&bull;&nbsp;
                <a href="${site}/privacy" style="color:${MUTED};text-decoration:none;">Privacy Policy</a>
                &nbsp;&bull;&nbsp;
                <a href="mailto:${SUPPORT}" style="color:${MUTED};text-decoration:none;">Contact Support</a>
              </div>
              <div style="font-size:13px;color:${MUTED};padding-top:14px;">${SUPPORT}</div>
              <div style="font-size:11px;color:#8f8a82;padding-top:18px;">&copy; ${new Date().getFullYear()} Storelo. All rights reserved.</div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    firstName ? `Hello, ${firstName}!` : "Hello!",
    isReset ? "Reset your Storelo password." : "Verify your Storelo email.",
    "",
    `Your OTP is: ${code}`,
    "This OTP is valid for the next 5 minutes.",
    "Please do not share this code with anyone.",
    "",
    `${buttonText}: ${buttonUrl}`,
  ].join("\n");

  return { subject, text, html };
}