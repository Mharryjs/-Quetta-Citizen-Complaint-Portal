"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AREAS, CATEGORIES, STATUSES } from "@/lib/office";
import { daysUntil, pakDate, timeAgo } from "@/lib/format";
import type { CaseCard } from "@/lib/types";
import { AlertIcon, ClockIcon, PlusIcon, SearchIcon } from "@/components/icons";

const TONES: Record<string, string> = {
  info: "border-sky-200 bg-sky-50 text-sky-800",
  warn: "border-amber-200 bg-amber-50 text-amber-800",
  ok: "border-emerald-200 bg-emerald-50 text-emerald-800",
  bad: "border-red-200 bg-red-50 text-red-800",
};

const statusMeta = (value: string) =>
  STATUSES.find((s) => s.value === value) ?? { value, label: value, tone: "info" };

const categoryLabel = (value: string) =>
  CATEGORIES.find((c) => c.value === value)?.label ?? value;

function dueLine(item: CaseCard) {
  const left = daysUntil(item.dueOn);
  if (item.status === "closed") return { text: "Disposed", bad: false };
  if (left === null) return { text: "No date", bad: false };
  if (left < 0) return { text: `${Math.abs(left)} din late`, bad: true };
  if (left === 0) return { text: "Aaj last date", bad: true };
  return { text: `${left} din baki`, bad: false };
}

export default function CaseBoard({
  rows,
  canWrite,
  canCreate,
}: {
  rows: CaseCard[];
  // canWrite  → officer pen (status / priority / due date)
  // canCreate → any active account may register a fresh application
  canWrite: boolean;
  canCreate: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [openFile, setOpenFile] = useState<number | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of rows) map.set(row.status, (map.get(row.status) ?? 0) + 1);
    return map;
  }, [rows]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (filter !== "all" && row.status !== filter) return false;
      if (!q) return true;
      return [row.fileNo, row.subject, row.applicant, row.area, row.officerName]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q));
    });
  }, [rows, query, filter]);

  const stats = useMemo(() => {
    const open = rows.filter((r) => r.status !== "closed").length;
    const urgent = rows.filter((r) => r.priority === "urgent" && r.status !== "closed").length;
    const late = rows.filter(
      (r) => r.status !== "closed" && (daysUntil(r.dueOn) ?? 1) < 0,
    ).length;
    return [
      { label: "Chaloo files", value: open, tone: "text-ink" },
      { label: "Urgent / priority", value: urgent, tone: "text-gold" },
      { label: "Time se zyada", value: late, tone: "text-clay" },
      { label: "Disposed", value: rows.length - open, tone: "text-leaf" },
    ];
  }, [rows]);

  async function setStatus(id: number, status: string) {
    setOpenFile(id);
    const res = await fetch(`/api/cases/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setOpenFile(null);
    if (res.ok) router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border border-line bg-card p-3 sm:p-4">
            <p className={`font-serif text-2xl leading-none font-semibold sm:text-3xl ${s.tone}`}>
              {s.value}
            </p>
            <p className="mt-1.5 text-[0.78rem] leading-snug text-muted">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4.5 w-4.5 -translate-y-1/2 text-muted" />
          <input
            className="field pl-10"
            placeholder="File number, subject ya madadgar dhoondein"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search files"
          />
        </div>
        {canCreate ? (
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-leaf px-4 text-sm font-semibold text-white active:scale-[0.99] sm:w-auto"
          >
            <PlusIcon className="h-4.5 w-4.5" />
            Naya file
          </button>
        ) : (
          <span className="chip w-full justify-center bg-card text-muted sm:w-auto">
            Entry band (paused account)
          </span>
        )}
      </div>

      <div className="rail -mx-4 px-4 sm:mx-0 sm:px-0">
        <FilterChip
          label={`Sab (${rows.length})`}
          active={filter === "all"}
          onClick={() => setFilter("all")}
        />
        {STATUSES.map((s) => (
          <FilterChip
            key={s.value}
            label={`${s.label} (${counts.get(s.value) ?? 0})`}
            active={filter === s.value}
            onClick={() => setFilter(s.value)}
          />
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-card/60 px-5 py-12 text-center">
          <p className="font-serif text-lg">Koi file nahi mili</p>
          <p className="mt-1 text-sm text-muted">
            Filter badlein ya naya file register karein.
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((item) => {
            const meta = statusMeta(item.status);
            const due = dueLine(item);
            return (
              <li key={item.id} className="h-full">
                <article className="flex h-full flex-col gap-3 rounded-2xl border border-line bg-card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/cases/${item.id}`} className="group min-w-0 flex-1">
                      <p className="font-mono text-[0.72rem] tracking-tight text-muted">
                        {item.fileNo}
                      </p>
                      <h3 className="mt-1 line-clamp-2 font-serif text-[1.02rem] leading-snug font-semibold group-hover:underline">
                        {item.subject}
                      </h3>
                    </Link>
                    {item.priority === "urgent" ? (
                      <span className="chip border-red-200 bg-red-50 px-2 py-0.5 text-[0.7rem] font-semibold text-red-700">
                        Urgent
                      </span>
                    ) : null}
                  </div>

                  <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[0.82rem]">
                    <dt className="text-muted">Aawe</dt>
                    <dd className="text-right sm:text-left">{item.applicant ?? "—"}</dd>
                    <dt className="text-muted">Category</dt>
                    <dd className="text-right sm:text-left">{categoryLabel(item.category)}</dd>
                    <dt className="text-muted">Area</dt>
                    <dd className="text-right sm:text-left">{item.area ?? "Quetta"}</dd>
                    <dt className="text-muted">File on</dt>
                    <dd className="text-right sm:text-left">{pakDate(item.filedOn)}</dd>
                    <dt className="text-muted">Update</dt>
                    {/* relative time is allowed to be a minute off between the
                        server render and the phone, so no hydration fuss here */}
                    <dd className="text-right text-muted sm:text-left" suppressHydrationWarning>
                      {timeAgo(item.updatedAt)}
                    </dd>
                  </dl>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                    <span className={`chip ${TONES[meta.tone] ?? TONES.info}`}>{meta.label}</span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs ${
                        due.bad ? "font-semibold text-clay" : "text-muted"
                      }`}
                    >
                      <ClockIcon className="h-4 w-4" />
                      {due.text}
                    </span>
                  </div>

                  {canWrite ? (
                    <label className="flex items-center gap-2 border-t border-line pt-3 text-xs text-muted">
                      <span className="shrink-0">Status</span>
                      <select
                        className="field min-h-10 py-1.5 text-sm"
                        value={item.status}
                        disabled={openFile === item.id}
                        onChange={(e) => setStatus(item.id, e.target.value)}
                      >
                        {STATUSES.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <Link
                      href={`/cases/${item.id}`}
                      className="border-t border-line pt-3 text-sm font-semibold text-leaf"
                    >
                      File kholein →
                    </Link>
                  )}
                </article>
              </li>
            );
          })}
        </ul>
      )}

      <p className="pb-2 text-center text-xs text-muted sm:hidden">
        {visible.length} file{visible.length === 1 ? "" : "s"} is screen par
      </p>

      <NewFileSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        canCreate={canCreate}
      />

      {/* Phone-only quick action, kept clear of the bottom bar and the notch */}
      {canCreate && !sheetOpen ? (
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-label="Naya file register karein"
          className="fixed right-4 bottom-[calc(4.6rem+env(safe-area-inset-bottom))] z-30 grid h-13 w-13 place-items-center rounded-full bg-leaf text-white shadow-lg active:scale-95 sm:hidden"
        >
          <PlusIcon className="h-6 w-6" />
        </button>
      ) : null}
    </div>
  );
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`chip shrink-0 scroll-snap-align-start transition ${
        active ? "border-leaf bg-leaf text-white" : "bg-card text-muted"
      }`}
    >
      {label}
    </button>
  );
}

function NewFileSheet({
  open,
  onClose,
  canCreate,
}: {
  open: boolean;
  onClose: () => void;
  canCreate: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    subject: "",
    applicant: "",
    category: "general",
    area: AREAS[0],
    dueOn: "",
    priority: "normal",
    notes: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/cases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);

    if (!res.ok) {
      setError(data.error ?? "File register nahi hui");
      return;
    }
    setForm({ ...form, subject: "", applicant: "", notes: "" });
    onClose();
    router.refresh();
  }

  const label = "text-[0.8rem] font-medium text-muted";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 sm:items-center sm:p-4">
      <button type="button" aria-label="Close" className="absolute inset-0" onClick={onClose} />
      <form
        onSubmit={submit}
        className="sheet-in relative max-h-[92dvh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-t-2xl border border-line bg-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-semibold">Naya file register</h2>
            <p className="mt-1 text-sm text-muted">
              File number apne aap ban jayega (QDC/year/number).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line text-lg"
            aria-label="Band karein"
          >
            ×
          </button>
        </div>

        {!canCreate ? (
          <p className="mt-4 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
            Account paused hai — section officer se baat karein, tab tak entry save nahi hogi.
          </p>
        ) : null}

        <div className="mt-4 flex flex-col gap-4">
          <div>
            <label className={label} htmlFor="nf-subject">
              Subject
            </label>
            <textarea
              id="nf-subject"
              rows={2}
              className="field mt-1"
              placeholder="Misal: Mutation of plot 12, Jiwri Town"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="nf-applicant">
                Applicant
              </label>
              <input
                id="nf-applicant"
                className="field mt-1"
                value={form.applicant}
                onChange={(e) => setForm({ ...form, applicant: e.target.value })}
              />
            </div>
            <div>
              <label className={label} htmlFor="nf-category">
                Category
              </label>
              <select
                id="nf-category"
                className="field mt-1"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={label} htmlFor="nf-area">
                Area / mohallah
              </label>
              <select
                id="nf-area"
                className="field mt-1"
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
              >
                {AREAS.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label} htmlFor="nf-due">
                Last date
              </label>
              <input
                id="nf-due"
                type="date"
                className="field mt-1"
                value={form.dueOn}
                onChange={(e) => setForm({ ...form, dueOn: e.target.value })}
              />
            </div>
          </div>

          <fieldset>
            <legend className={label}>Priority</legend>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {["normal", "urgent"].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setForm({ ...form, priority: p })}
                  className={`min-h-11 rounded-xl border text-sm font-medium capitalize ${
                    form.priority === p
                      ? "border-leaf bg-leaf-soft text-leaf"
                      : "border-line bg-white text-muted"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label className={label} htmlFor="nf-notes">
              Roznamcha / notes
            </label>
            <textarea
              id="nf-notes"
              rows={3}
              className="field mt-1"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          {error ? <p className="text-sm text-clay">{error}</p> : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-12 rounded-xl border border-line bg-white px-5 text-sm font-medium"
            >
              Rehne dein
            </button>
            <button
              type="submit"
              disabled={busy || !canCreate}
              className="min-h-12 rounded-xl bg-leaf px-5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {busy ? "Saving…" : "Register karein"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
