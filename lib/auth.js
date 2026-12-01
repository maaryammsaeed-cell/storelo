import { SignJWT, jwtVerify } from "jose";

const secret = new TextEncoder().encode(process.env.JWT_SECRET);

export async function createToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);//Signing code:   Library signature roughly generate karti hai:
}

export async function verifyToken(token) {
  try {
    const { payload } = await jwtVerify(token, secret);//verification code
    return payload;
  } catch {
    return null;
  }
}