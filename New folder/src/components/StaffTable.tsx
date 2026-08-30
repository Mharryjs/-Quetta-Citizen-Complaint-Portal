"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { initials } from "@/lib/format";

export type StaffItem = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  cnic: string | null;
  role: string;
  section: string | null;
  active: boolean;
  joinedOn: string;
  fileCount: number;
};

const ROLE_LABEL: Record<string, string> = {
  officer: "Section Officer",
  staff: "Office Staff",
  clerk: "Head Clerk",
};

// Cards on phone and tablet-portrait, a real table from lg up. Two layouts,
// one data set — that is the only way the register stays readable everywhere.
export default function StaffTable({
  rows,
  canApprove,
  currentId,
}: {
  rows: StaffItem[];
  canApprove: boolean;
  currentId: number;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);

  async function toggle(row: StaffItem) {
    setBusyId(row.id);
    await fetch(`/api/users/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !row.active }),
    });
    setBusyId(null);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">
        Jo log <code className="text-ink">POST /api/auth/signup</code> se register hote hain woh
        yahan aate hain. Officer kisi ka kaam <em>pause</em> kar sakta hai — phir us account se
        koi entry save nahi hoti.
      </p>

      <div className="flex flex-col gap-2.5 lg:hidden">
        {rows.map((row) => (
          <article key={row.id} className="rounded-2xl border border-line bg-card p-4">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-leaf-soft text-sm font-semibold text-leaf">
                {initials(row.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  {row.name}
                  {row.id === currentId ? (
                    <span className="ml-2 text-xs font-normal text-muted">(aap)</span>
                  ) : null}
                </p>
                <p className="truncate text-sm text-muted">{row.email}</p>
                <p className="mt-1 text-xs text-muted">
                  {ROLE_LABEL[row.role] ?? row.role} · {row.section ?? "—"}
                </p>
              </div>
              <span
                className={`chip shrink-0 py-0.5 text-[0.7rem] ${
                  row.active
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                {row.active ? "Active" : "Paused"}
              </span>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
              <dt className="text-muted">Mobile</dt>
              <dd className="text-right sm:text-left">{row.phone ?? "—"}</dd>
              <dt className="text-muted">CNIC</dt>
              <dd className="text-right sm:text-left">{row.cnic ?? "—"}</dd>
              <dt className="text-muted">Joined</dt>
              <dd className="text-right sm:text-left">{row.joinedOn}</dd>
              <dt className="text-muted">Files</dt>
              <dd className="text-right sm:text-left">{row.fileCount}</dd>
            </dl>

            {canApprove && row.id !== currentId ? (
              <button
                type="button"
                disabled={busyId === row.id}
                onClick={() => toggle(row)}
                className="mt-3 min-h-11 w-full rounded-xl border border-line bg-white text-sm font-semibold disabled:opacity-60"
              >
                {row.active ? "Kaam rok dein" : "Dobara chalu karein"}
              </button>
            ) : null}
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto rounded-2xl border border-line bg-card lg:block">
        <table className="w-full min-w-[46rem] text-left text-sm">
          <thead className="border-b border-line bg-paper/70 text-xs text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Naam</th>
              <th className="px-4 py-3 font-medium">Post</th>
              <th className="px-4 py-3 font-medium">Section</th>
              <th className="px-4 py-3 font-medium">Mobile</th>
              <th className="px-4 py-3 font-medium">CNIC</th>
              <th className="px-4 py-3 font-medium">Joined</th>
              <th className="px-4 py-3 font-medium">Files</th>
              <th className="px-4 py-3 font-medium">State</th>
              {canApprove ? <th className="px-4 py-3" /> : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-line/70 last:border-0">
                <td className="px-4 py-3">
                  <p className="font-medium">{row.name}</p>
                  <p className="text-xs text-muted">{row.email}</p>
                </td>
                <td className="px-4 py-3">{ROLE_LABEL[row.role] ?? row.role}</td>
                <td className="px-4 py-3">{row.section ?? "—"}</td>
                <td className="px-4 py-3 whitespace-nowrap">{row.phone ?? "—"}</td>
                <td className="px-4 py-3 whitespace-nowrap">{row.cnic ?? "—"}</td>
                <td className="px-4 py-3 whitespace-nowrap">{row.joinedOn}</td>
                <td className="px-4 py-3">{row.fileCount}</td>
                <td className="px-4 py-3">
                  <span
                    className={`chip py-0.5 text-[0.7rem] ${
                      row.active
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                  >
                    {row.active ? "Active" : "Pending"}
                  </span>
                </td>
                {canApprove ? (
                  <td className="px-4 py-3 text-right">
                    {row.id === currentId ? null : (
                      <button
                        type="button"
                        disabled={busyId === row.id}
                        onClick={() => toggle(row)}
                        className="min-h-10 rounded-lg border border-line bg-white px-3 text-xs font-semibold disabled:opacity-60"
                      >
                        {row.active ? "Suspend" : "Approve"}
                      </button>
                    )}
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
