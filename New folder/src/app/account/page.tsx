import { desc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { cases, sessions, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed } from "@/db/seed";
import { OFFICER } from "@/db/seed";
import { pakDateTime } from "@/lib/format";
import { LogoutButton } from "@/components/AppShell";
import AppShell from "@/components/AppShell";
import { initials } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  await ensureSeed();
  const user = await getCurrentUser();
  if (!user) redirect("/");

  const [profile] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
  if (!profile) redirect("/");

  const [mine] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(cases)
    .where(eq(cases.officerId, user.id));

  const [open] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(cases)
    .where(sql`${cases.officerId} = ${user.id} and ${cases.status} <> 'closed'`);

  const [devices] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(sessions)
    .where(eq(sessions.userId, user.id));

  const rows = await db
    .select({
      id: cases.id,
      fileNo: cases.fileNo,
      subject: cases.subject,
      status: cases.status,
      dueOn: sql<string | null>`${cases.dueOn}::text`,
    })
    .from(cases)
    .where(eq(cases.officerId, user.id))
    .orderBy(desc(cases.updatedAt))
    .limit(5);

  return (
    <AppShell user={user}>
      <div className="flex flex-col gap-4">
        <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-leaf text-lg font-semibold text-white">
              {initials(profile.name)}
            </span>
            <div className="min-w-0">
              <h2 className="truncate font-serif text-xl font-semibold">{profile.name}</h2>
              <p className="truncate text-sm text-muted">{profile.email}</p>
              <p className="mt-0.5 text-xs text-muted">
                {profile.role} · {profile.section ?? "Record Room"}
              </p>
            </div>
          </div>

          <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2">
            {[
              ["Mobile", profile.phone ?? "—"],
              ["CNIC", profile.cnic ?? "—"],
              ["Joining", pakDateTime(profile.createdAt)],
              ["Active sessions", String(devices?.total ?? 0)],
              ["Files assigned", String(mine?.total ?? 0)],
              ["Still open", String(open?.total ?? 0)],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-muted">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Link
              href="/dashboard"
              className="min-h-11 flex-1 rounded-xl bg-leaf px-4 text-center text-sm font-semibold text-white"
            >
              Register par wapas
            </Link>
            <LogoutButton className="flex-1" />
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
          <h3 className="font-serif text-lg font-semibold">Meri files</h3>
          {rows.length === 0 ? (
            <p className="mt-2 text-sm text-muted">Is account par koi file assign nahi hai.</p>
          ) : (
            <ul className="mt-3 flex flex-col">
              {rows.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/cases/${r.id}`}
                    className="flex items-start justify-between gap-3 border-b border-line py-3 last:border-0"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{r.subject}</span>
                      <span className="font-mono text-[0.7rem] text-muted">{r.fileNo}</span>
                    </span>
                    <span className="chip shrink-0 py-0.5 text-[0.7rem]">{r.status}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-dashed border-line p-4 text-xs text-muted">
          Office login: <span className="font-mono text-ink">{OFFICER.email}</span>. Password sirf
          officer ke paas hai — naya staff account sign-up form se banta hai.
        </section>
      </div>
    </AppShell>
  );
}
