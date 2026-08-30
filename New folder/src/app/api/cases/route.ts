import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { cases } from "@/db/schema";
import { requireUser } from "@/lib/permissions";
import { CATEGORIES } from "@/lib/office";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const KNOWN_CATEGORIES = new Set(CATEGORIES.map((c) => c.value));

// QDC/2026/0141 style numbering, year + running id of the row we just took.
function buildFileNo(id: number) {
  return `QDC/${new Date().getFullYear()}/${String(id).padStart(4, "0")}`;
}

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });

  const rows = await db
    .select()
    .from(cases)
    .orderBy(desc(cases.createdAt))
    .limit(100);

  return NextResponse.json({ cases: rows });
}

export async function POST(request: Request) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  if (user.active === false) {
    return NextResponse.json({ error: "Account paused hai" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const subject = String(body?.subject ?? "").trim();
  const applicant = String(body?.applicant ?? "").trim();
  const category = String(body?.category ?? "general");
  const area = String(body?.area ?? "").trim();
  const dueOn = String(body?.dueOn ?? "").trim();
  const notes = String(body?.notes ?? "").trim();
  const priority = body?.priority === "urgent" ? "urgent" : "normal";

  if (subject.length < 5) {
    return NextResponse.json(
      { error: "Subject bohat chhota hai", fieldErrors: { subject: "Min 5 characters" } },
      { status: 422 },
    );
  }
  if (!KNOWN_CATEGORIES.has(category)) {
    return NextResponse.json(
      { error: "Category theek nahi", fieldErrors: { category: "Unknown category" } },
      { status: 422 },
    );
  }
  if (dueOn && !/^\d{4}-\d{2}-\d{2}$/.test(dueOn)) {
    return NextResponse.json(
      { error: "Due date theek nahi", fieldErrors: { dueOn: "Use YYYY-MM-DD" } },
      { status: 422 },
    );
  }

  const [row] = await db
    .insert(cases)
    .values({
      // Placeholder, replaced with the real register number right after insert
      // so the number can never collide with another row.
      fileNo: `tmp-${crypto.randomUUID()}`,
      subject,
      applicant: applicant || null,
      category,
      area: area || null,
      priority,
      dueOn: dueOn || null,
      notes: notes || null,
      status: "new",
      officerId: user.id,
    })
    .returning();

  await db.update(cases).set({ fileNo: buildFileNo(row.id) }).where(eq(cases.id, row.id));
  row.fileNo = buildFileNo(row.id);

  revalidatePath("/dashboard");
  revalidatePath("/");

  return NextResponse.json({ case: row }, { status: 201 });
}


