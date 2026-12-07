// Shared email format check.
//
// Note: "user@site.c" is NOT a valid email because no single-letter TLD exists.
// The domain must end with at least two letters (com, co, pk, uk, ...).
const EMAIL_PATTERN =
  /^[a-z0-9!#$%&'*+\/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+\/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;

export function isValidEmail(value) {
  const email = String(value ?? "").trim();

  if (!email || email.length > 254) return false;

  const at = email.lastIndexOf("@");
  if (at < 1 || at > 64) return false;

  return EMAIL_PATTERN.test(email);
}
