import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "musee_admin";

function token() {
  const pwd = process.env.ADMIN_PASSWORD;
  if (!pwd) return null;
  return crypto.createHmac("sha256", pwd).update("musee-admin-v1").digest("hex");
}

export async function isAdmin() {
  const t = token();
  const v = (await cookies()).get(COOKIE)?.value;
  return Boolean(t && v && v.length === t.length && crypto.timingSafeEqual(Buffer.from(v), Buffer.from(t)));
}

export async function login(password: string) {
  const pwd = process.env.ADMIN_PASSWORD;
  if (!pwd) return false;
  const a = crypto.createHash("sha256").update(password).digest();
  const b = crypto.createHash("sha256").update(pwd).digest();
  if (!crypto.timingSafeEqual(a, b)) return false;
  (await cookies()).set(COOKIE, token()!, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/admin", maxAge: 60 * 60 * 12 });
  return true;
}

export async function logout() {
  (await cookies()).delete({ name: COOKIE, path: "/admin" });
}
