import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";

const COOKIE = "qdc_session";
const DAYS = 7;

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: false,
  maxAge: 60 * 60 * 24 * DAYS,
};

// scrypt from node:crypto keeps us off native build deps. Format: algo$salt$hash
export function hashPassword(plain: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(plain, salt, 64).toString("hex");
  return `s2$${salt}$${hash}`;
}

export function verifyPassword(plain: string, stored: string) {
  const [algo, salt, hash] = stored.split("$");
  if (algo !== "s2" || !salt || !hash) return false;
  const check = Buffer.from(scryptSync(plain, salt, 64).toString("hex"), "utf8");
  const expected = Buffer.from(hash, "utf8");
  return check.length === expected.length && timingSafeEqual(check, expected);
}

export async function startSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + DAYS * 24 * 60 * 60 * 1000);

  await db.insert(sessions).values({ token, userId, expiresAt });

  const jar = await cookies();
  jar.set(COOKIE, token, cookieOptions);
  return token;
}

export async function endCurrentSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.token, token));
  }
  jar.delete(COOKIE);
}

// Returns the signed in user, or null. Silent by design — pages decide whether
// a null means "redirect to login" or "show the public view".
export async function getCurrentUser() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;

  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      cnic: users.cnic,
      role: users.role,
      section: users.section,
      active: users.active,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(gt(sessions.expiresAt, new Date()), eq(sessions.token, token)))
    .limit(1);

  return row ?? null;
}

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;
