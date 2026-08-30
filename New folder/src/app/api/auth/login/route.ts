import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { startSession, verifyPassword } from "@/lib/auth";
import { ensureSeed } from "@/db/seed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email aur password dono chahiye", fieldErrors: { email: !email ? "Required" : "", password: !password ? "Required" : "" } },
      { status: 422 },
    );
  }

  // Keeps the very first login on a fresh database working.
  await ensureSeed();

  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

  // Same message for unknown email and wrong password on purpose.
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json({ error: "Email ya password ghalat hai", invalid: true }, { status: 401 });
  }

  await startSession(user.id);

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      section: user.section,
      active: user.active,
    },
  });
}
