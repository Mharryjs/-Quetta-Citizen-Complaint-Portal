import { redirect } from "next/navigation";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { cases, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed } from "@/db/seed";
import { isOfficer } from "@/lib/permissions";
import type { CaseCard } from "@/lib/types";
import AppShell from "@/components/AppShell";
import CaseBoard from "@/components/CaseBoard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await ensureSeed();
  const user = await getCurrentUser();
  if (!user) redirect("/");

  const rows = await db
    .select({
      id: cases.id,
      fileNo: cases.fileNo,
      subject: cases.subject,
      applicant: cases.applicant,
      category: cases.category,
      status: cases.status,
      priority: cases.priority,
      area: cases.area,
      notes: cases.notes,
      officerName: users.name,
      // ::text keeps the date out of JS Date parsing, so Quetta mornings do
      // not turn into the previous night on a phone set to another timezone.
      filedOn: sql<string>`${cases.filedOn}::text`,
      dueOn: sql<string | null>`${cases.dueOn}::text`,
      updatedAt: sql<string>`${cases.updatedAt}::text`,
    })
    .from(cases)
    .leftJoin(users, eq(users.id, cases.officerId))
    .orderBy(desc(cases.createdAt), desc(cases.id))
    .limit(120);

  const paused = user.active === false;

  const cards: CaseCard[] = rows.map((r) => ({
    id: r.id,
    fileNo: r.fileNo,
    subject: r.subject,
    applicant: r.applicant,
    category: r.category,
    status: r.status,
    priority: r.priority,
    area: r.area,
    officerName: r.officerName,
    filedOn: r.filedOn,
    dueOn: r.dueOn,
    notes: r.notes,
    updatedAt: r.updatedAt,
  }));

  return (
    <AppShell user={user}>
      <div className="mb-4 rounded-2xl border border-line bg-card px-4 py-3.5">
        <p className="text-sm">
          <span className="font-semibold">Assalam-o-Alaikum, {user.name}.</span>{" "}
          <span className="text-muted">
            {isOfficer(user)
              ? "Aap ke paas status badalne ki ijazat hai."
              : "Aap register parh aur naya file likh sakte hain; status officer deta hai."}
          </span>
        </p>
        {paused ? (
          <p className="mt-1.5 text-xs text-gold">
            Aap ka kaam officer ne farzi taur par roka hua hai — jab tak list se dobara chalu na
            ho, koi entry save nahi hogi.
          </p>
        ) : null}
      </div>
      <CaseBoard rows={cards} canWrite={!paused && isOfficer(user)} canCreate={!paused} />
    </AppShell>
  );
}
