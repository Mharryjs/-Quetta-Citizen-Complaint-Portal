import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireUser, isOfficer } from "@/lib/permissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Approval switch for accounts that came from the public sign-up form.
export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Login required" }, { status: 401 });
  if (!isOfficer(user)) {
    return NextResponse.json({ error: "Sirf officer approve kar sakta hai" }, { status: 403 });
  }

  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "Bad id" }, { status: 400 });

  const body = await request.json().catch(() => null);
  if (typeof body?.active !== "boolean") {
    return NextResponse.json({ error: "active (boolean) chahiye" }, { status: 422 });
  }

  const [updated] = await db
    .update(users)
    .set({ active: body.active })
    .where(eq(users.id, id))
    .returning({ id: users.id, name: users.name, email: users.email, active: users.active });

  if (!updated) return NextResponse.json({ error: "User nahi mila" }, { status: 404 });

  revalidatePath("/staff");
  return NextResponse.json({ user: updated });
}
