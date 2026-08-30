import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { caseLogs, cases } from "@/db/schema";
import { requireUser } from "@/lib/permissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const caseId = Number(id);
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  if (user.active === false) {
    return NextResponse.json({ error: "Account paused hai" }, { status: 403 });
  }
  if (!Number.isInteger(caseId) || caseId <= 0) {
    return NextResponse.json({ error: "Bad id" }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const text = String(body?.body ?? "").trim();
  if (text.length < 3) {
    return NextResponse.json({ error: "Note likhein" }, { status: 422 });
  }

  const [owned] = await db.select({ id: cases.id }).from(cases).where(eq(cases.id, caseId)).limit(1);
  if (!owned) return NextResponse.json({ error: "File nahi mili" }, { status: 404 });

  const [log] = await db
    .insert(caseLogs)
    .values({ caseId, author: user.name, body: text.slice(0, 1000) })
    .returning();

  await db
    .update(cases)
    .set({ updatedAt: sql`now()` })
    .where(eq(cases.id, caseId));

  revalidatePath(`/cases/${caseId}`);
  revalidatePath("/dashboard");

  return NextResponse.json({ log }, { status: 201 });
}
