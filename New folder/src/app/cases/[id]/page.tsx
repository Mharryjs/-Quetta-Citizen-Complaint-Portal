import { notFound, redirect } from "next/navigation";
import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { caseLogs, cases, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed } from "@/db/seed";
import { isOfficer } from "@/lib/permissions";
import AppShell from "@/components/AppShell";
import CaseWorkspace from "@/components/CaseWorkspace";

export const dynamic = "force-dynamic";

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  await ensureSeed();
  const user = await getCurrentUser();
  if (!user) redirect("/");

  const paused = user.active === false;

  const { id } = await params;
  const caseId = Number(id);
  if (!Number.isInteger(caseId) || caseId <= 0) notFound();

  const [row] = await db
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
      filedOn: sql<string>`${cases.filedOn}::text`,
      dueOn: sql<string | null>`${cases.dueOn}::text`,
      updatedAt: sql<string>`${cases.updatedAt}::text`,
    })
    .from(cases)
    .leftJoin(users, eq(users.id, cases.officerId))
    .where(eq(cases.id, caseId))
    .limit(1);

  // `?? notFound()` keeps the narrowed type for the props below
  const detail = row ?? notFound();

  const history = await db
    .select({
      id: caseLogs.id,
      author: caseLogs.author,
      body: caseLogs.body,
      createdAt: sql<string>`${caseLogs.createdAt}::text`,
    })
    .from(caseLogs)
    .where(eq(caseLogs.caseId, caseId))
    .orderBy(asc(caseLogs.createdAt), desc(caseLogs.id));

  return (
    <AppShell user={user}>
      <CaseWorkspace
        item={detail}
        logs={history}
        officer={isOfficer(user)}
        readOnly={paused}
        userName={user.name}
      />
    </AppShell>
  );
}
