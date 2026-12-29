import "server-only";
import crypto from "node:crypto";
import { promisify } from "node:util";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { q } from "./db";

const scrypt = promisify(crypto.scrypt) as (p: string, s: Buffer, l: number) => Promise<Buffer>;
const COOKIE = "cimaise_session";
const DAYS = 30;

export type User = { id: string; email: string; is_admin: boolean };

export const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
export const newToken = () => crypto.randomBytes(32).toString("base64url");

export async function hashPassword(password: string) {
  const salt = crypto.randomBytes(16);
  return `${salt.toString("hex")}:${(await scrypt(password, salt, 64)).toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string | undefined) {
  // Sans compte, on calcule quand même : le temps de réponse ne révèle pas si l'adresse existe.
  const [salt, hash] = (stored ?? `${"0".repeat(32)}:${"0".repeat(128)}`).split(":");
  const got = await scrypt(password, Buffer.from(salt, "hex"), 64);
  return crypto.timingSafeEqual(got, Buffer.from(hash, "hex")) && Boolean(stored);
}

export async function createSession(userId: string) {
  const token = newToken();
  await q("delete from sessions where expires_at < now()");
  await q("insert into sessions values ($1, $2, now() + make_interval(days => $3))", [sha256(token), userId, DAYS]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: DAYS * 86400 });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await q("delete from sessions where token_hash = $1", [sha256(token)]);
  jar.delete(COOKIE);
}

export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [u] = await q<User>("select u.id, u.email, u.is_admin from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()", [sha256(token)]);
  return u ?? null;
});

export async function requireUser() {
  return (await getUser()) ?? redirect("/connexion");
}

export async function requireAdmin() {
  const u = await requireUser();
  return u.is_admin ? u : notFound();
}

/** Compte une tentative ; renvoie false une fois la limite dépassée. */
export async function allow(key: string, max: number, minutes: number) {
  const [r] = await q<{ count: number }>(
    `insert into rate_limits as r values ($1, 1, now() + make_interval(mins => $2))
     on conflict (key) do update set
       count = case when r.reset_at < now() then 1 else r.count + 1 end,
       reset_at = case when r.reset_at < now() then excluded.reset_at else r.reset_at end
     returning count`,
    [key, minutes],
  );
  return r.count <= max;
}

/** Empreinte de l'adresse IP, salée et différente chaque jour : l'adresse elle-même n'est jamais enregistrée. */
export async function clientKey() {
  const h = await headers();
  return crypto.createHmac("sha256", process.env.DATABASE_URL ?? "").update(`${new Date().toISOString().slice(0, 10)} ${h.get("x-forwarded-for")?.split(",")[0].trim() || "local"}`).digest("hex").slice(0, 24);
}
