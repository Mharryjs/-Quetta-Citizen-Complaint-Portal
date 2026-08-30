import { desc, eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed } from "@/db/seed";
import { isOfficer } from "@/lib/permissions";
import { pakDate } from "@/lib/format";
import AppShell from "@/components/AppShell";
import StaffTable from "@/components/StaffTable";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  await ensureSeed();
  const user = await getCurrentUser();
  if (!user) redirect("/");

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      cnic: users.cnic,
      role: users.role,
      section: users.section,
      active: users.active,
      createdAt: sql<string>`${users.createdAt}::text`,
      fileCount: sql<number>`(select count(*)::int from cases where cases.officer_id = users.id)`,
    })
    .from(users)
    .orderBy(desc(users.createdAt))
    .limit(80);

  return (
    <AppShell user={user}>
      <StaffTable
        rows={rows.map((r) => ({
          id: r.id,
          name: r.name,
          email: r.email,
          phone: r.phone,
          cnic: r.cnic,
          role: r.role,
          section: r.section,
          active: r.active,
          joinedOn: pakDate(r.createdAt),
          fileCount: Number(r.fileCount),
        }))}
        canApprove={isOfficer(user)}
        currentId={user.id}
      />
    </AppShell>
  );
}
