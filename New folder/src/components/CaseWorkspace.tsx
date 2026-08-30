"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { STATUSES } from "@/lib/office";
import { daysUntil, pakDate, pakDateTime } from "@/lib/format";
import type { CaseCard, CaseLogItem } from "@/lib/types";
import { AlertIcon, CheckIcon } from "@/components/icons";

const TONES: Record<string, string> = {
  info: "border-sky-200 bg-sky-50 text-sky-800",
  warn: "border-amber-200 bg-amber-50 text-amber-800",
  ok: "border-emerald-200 bg-emerald-50 text-emerald-800",
  bad: "border-red-200 bg-red-50 text-red-800",
};

export default function CaseWorkspace({
  item,
  logs,
  officer,
  readOnly,
  userName,
}: {
  item: CaseCard & { notes: string | null };
  logs: CaseLogItem[];
  // only the officer's pen moves a file forward
  officer: boolean;
  // a paused account, whoever it is, may read but not write
  readOnly: boolean;
  userName: string;
}) {
  const canWrite = officer && !readOnly;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState("");
  const [note, setNote] = useState("");
  const [notesDraft, setNotesDraft] = useState(item.notes ?? "");

  const meta = STATUSES.find((s) => s.value === item.status);
  const left = daysUntil(item.dueOn);

  async function patch(payload: Record<string, unknown>) {
    setBusy(true);
    setFlash("");
    const res = await fetch(`/api/cases/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setFlash(data.error ?? "Update nahi hua");
      return;
    }
    router.refresh();
  }

  async function addNote(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const res = await fetch(`/api/cases/${item.id}/notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: note }),
    });
    setBusy(false);
    if (res.ok) {
      setNote("");
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      setFlash(data.error ?? "Note nahi likha gaya");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-muted">{item.fileNo}</span>
          <span className={`chip ${TONES[meta?.tone ?? "info"]} py-0.5`}>
            {meta?.label ?? item.status}
          </span>
          {item.priority === "urgent" ? (
            <span className="chip border-red-200 bg-red-50 py-0.5 text-red-700">Urgent</span>
          ) : null}
        </div>

        <h2 className="mt-2.5 font-serif text-[1.35rem] leading-snug font-semibold sm:text-2xl">
          {item.subject}
        </h2>

        {item.status !== "closed" && left !== null && left < 0 ? (
          <p className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            <AlertIcon className="h-4 w-4 shrink-0" />
            Target se {Math.abs(left)} din zyada ho gaye hain.
          </p>
        ) : null}
        {item.status === "closed" ? (
          <p className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            <CheckIcon className="h-4 w-4 shrink-0" />
            File dispose ho chuki hai.
          </p>
        ) : null}

        <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2">
          {[
            ["Applicant", item.applicant ?? "—"],
            ["Area", item.area ?? "Quetta"],
            ["Category", item.category],
            ["Section officer", item.officerName ?? "Unassigned"],
            ["Filed on", pakDate(item.filedOn)],
            ["Last date", item.dueOn ? pakDate(item.dueOn) : "Tay nahi"],
            ["Last update", pakDateTime(item.updatedAt)],
            ["Signed in as", userName],
          ].map(([key, value]) => (
            <div key={key} className="flex justify-between gap-3 sm:block">
              <dt className="shrink-0 text-muted">{key}</dt>
              <dd className="text-right font-medium sm:text-left sm:mt-0.5">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {canWrite ? (
        <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
          <h3 className="font-serif text-lg font-semibold">Order sheet</h3>
          <p className="mt-1 text-sm text-muted">
            Status chunein — roznamcha me likha jayega.
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {STATUSES.map((s) => (
              <button
                key={s.value}
                type="button"
                disabled={busy || s.value === item.status}
                onClick={() => patch({ status: s.value })}
                className={`min-h-12 rounded-xl border px-3 text-sm font-medium transition active:scale-[0.99] disabled:opacity-60 ${
                  s.value === item.status
                    ? "border-leaf bg-leaf text-white"
                    : "border-line bg-white text-ink"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-sm">
              <span className="text-[0.8rem] font-medium text-muted">Last date</span>
              <input
                type="date"
                className="field mt-1"
                defaultValue={item.dueOn ?? ""}
                onBlur={(e) => {
                  if (e.target.value !== (item.dueOn ?? "")) patch({ dueOn: e.target.value });
                }}
              />
            </label>
            <label className="text-sm">
              <span className="text-[0.8rem] font-medium text-muted">Priority</span>
              <select
                className="field mt-1"
                value={item.priority}
                disabled={busy}
                onChange={(e) => patch({ priority: e.target.value })}
              >
                <option value="normal">Normal</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>
          </div>
        </section>
      ) : null}

      <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
        <h3 className="font-serif text-lg font-semibold">File notes</h3>
        <textarea
          rows={3}
          className="field mt-2"
          placeholder="File par kya kaam hua"
          value={notesDraft}
          disabled={readOnly}
          onChange={(e) => setNotesDraft(e.target.value)}
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted">
            {readOnly ? "Account paused hai — sirf parh sakte hain." : "Notes office ke sab log likh sakte hain."}
          </p>
          <button
            type="button"
            disabled={readOnly || busy}
            onClick={() => patch({ notes: notesDraft })}
            className="min-h-11 rounded-xl border border-leaf bg-leaf-soft px-4 text-sm font-semibold text-leaf disabled:opacity-60"
          >
            Notes save
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
        <h3 className="font-serif text-lg font-semibold">Movement history</h3>
        <ol className="mt-3 flex flex-col gap-3">
          {logs.length === 0 ? (
            <li className="text-sm text-muted">Abhi koi entry nahi.</li>
          ) : (
            logs.map((log) => (
              <li key={log.id} className="flex gap-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-leaf" />
                <div className="min-w-0 border-b border-line pb-3 last:border-0">
                  <p className="text-sm">{log.body}</p>
                  <p className="mt-1 text-xs text-muted">
                    {log.author} · {pakDateTime(log.createdAt)}
                  </p>
                </div>
              </li>
            ))
          )}
        </ol>

        <form onSubmit={addNote} className="mt-4">
          <label className="text-[0.8rem] font-medium text-muted" htmlFor="note-box">
            Nayi entry
          </label>
          <div className="mt-1 flex flex-col gap-2 sm:flex-row">
            <textarea
              id="note-box"
              rows={2}
              className="field flex-1"
              placeholder="Misal: Notice Party B ko registered post se bhej diya"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <button
              type="submit"
              disabled={busy || note.trim().length < 3}
              className="min-h-11 rounded-xl bg-leaf px-5 text-sm font-semibold text-white disabled:opacity-60 sm:self-end"
            >
              Likhein
            </button>
          </div>
        </form>

        {flash ? <p className="mt-3 text-sm text-clay">{flash}</p> : null}
      </section>
    </div>
  );
}
