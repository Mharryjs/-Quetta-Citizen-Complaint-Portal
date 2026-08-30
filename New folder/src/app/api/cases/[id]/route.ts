import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { caseLogs, cases } from "@/db/schema";
import { requireUser, isOfficer } from "@/lib/permissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_STATUS = new Set([
  "new",
  "review",
  "notice",
  "hearing",
  "forwarded",
  "closed",
  "objection",
]);

function parseId(raw: string) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const caseId = parseId(id);
  if (!caseId) return NextResponse.json({ error: "Bad id" }, { status: 400 });

  const [row] = await db.select().from(cases).where(eq(cases.id, caseId)).limit(1);
  if (!row) return NextResponse.json({ error: "File nahi mili" }, { status: 404 });


  const logs = await db
    .select()
    .from(caseLogs)
    .where(eq(caseLogs.caseId, caseId))
    .orderBy(sql`${caseLogs.createdAt} asc`);

  return NextResponse.json({ case: row, logs });
}

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const caseId = parseId(id);
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  if (!caseId) return NextResponse.json({ error: "Bad id" }, { status: 400 });
  if (user.active === false) {
    return NextResponse.json({ error: "Account paused hai" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const patch: Record<string, unknown> = {};

  if (typeof body?.status === "string") {
    // Status is the officer's pen work, nobody else signs it.
    if (!isOfficer(user)) {
      return NextResponse.json({ error: "Sirf section officer status badal sakta hai" }, { status: 403 });
    }
    if (!ALLOWED_STATUS.has(body.status)) {
      return NextResponse.json({ error: "Status theek nahi" }, { status: 422 });
    }
    patch.status = body.status;
    patch.closedAt = body.status === "closed" ? new Date() : null;
  }

  if (typeof body?.priority === "string") {
    patch.priority = body.priority === "urgent" ? "urgent" : "normal";
  }
  if (typeof body?.notes === "string") patch.notes = body.notes.trim() || null;
  if (typeof body?.dueOn === "string") {
    if (body.dueOn && !/^\d{4}-\d{2}-\d{2}$/.test(body.dueOn)) {
      return NextResponse.json({ error: "Due date theek nahi" }, { status: 422 });
    }
    patch.dueOn = body.dueOn || null;
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Kuch to bheja hota" }, { status: 422 });
  }

  // Keep updated_at honest even though the column has no trigger.
  const [updated] = await db
    .update(cases)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(cases.id, caseId))
    .returning();

  if (!updated) return NextResponse.json({ error: "File nahi mili" }, { status: 404 });

  await db.insert(caseLogs).values({
    caseId,
    author: user.name,
    body: `Status: ${patch.status ?? updated.status} · Priority: ${patch.priority ?? updated.priority}`,
  });

  revalidatePath("/dashboard");
  revalidatePath(`/cases/${caseId}`);

  return NextResponse.json({ case: updated });
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const caseId = parseId(id);
  const user = await requireUser();

  if (!user || !isOfficer(user)) {
    return NextResponse.json({ error: "Delete sirf officer kar sakta hai" }, { status: 403 });
  }
  if (!caseId) return NextResponse.json({ error: "Bad id" }, { status: 400 });

  await db.delete(cases).where(and(eq(cases.id, caseId)));

  revalidatePath("/dashboard");
  return NextResponse.json({ ok: true });
}
