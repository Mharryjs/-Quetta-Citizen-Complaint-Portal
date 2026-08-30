import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { caseLogs, cases, users } from "@/db/schema";
import { hashPassword } from "@/lib/auth";

// The officer login for this office. Kept here so a fresh database still
// boots with a working account instead of a locked door.
export const OFFICER = {
  name: "Shahryar Khan",
  email: "shahryar@gmail.com",
  password: "sh@hryar123",
  role: "officer",
  section: "Record Room",
  phone: "0345-1234567",
  cnic: "34401-1234567-2",
};

const DEMO_STAFF = [
  {
    name: "Abdul Rehman Bizoju",
    email: "rehman.b@quetta.gov.pk",
    password: "quetta123",
    role: "staff",
    section: "Revenue Section",
  },
  {
    name: "Nadia Kakar",
    email: "nadia.kakar@example.com",
    password: "quetta123",
    role: "staff",
    section: "Nazarat",
  },
  {
    name: "Muhammad Yousaf",
    email: "yousaf.shah@example.com",
    password: "quetta123",
    role: "clerk",
    section: "General Administration",
  },
];

type SeedUser = {
  name: string;
  email: string;
  password: string;
  role: string;
  section?: string;
  phone?: string;
  cnic?: string;
};

async function ensureUser(input: SeedUser) {
  const [existing] = await db.select().from(users).where(eq(users.email, input.email)).limit(1);
  if (existing) return existing;

  const [created] = await db
    .insert(users)
    .values({
      name: input.name,
      email: input.email,
      role: input.role,
      section: input.section ?? null,
      phone: input.phone ?? null,
      cnic: input.cnic ?? null,
      passwordHash: hashPassword(input.password),
    })
    .returning();

  return created;
}

function isoDay(offsetFromToday: number) {
  const d = new Date();
  d.setDate(d.getDate() + offsetFromToday);
  return d.toISOString().slice(0, 10);
}

// Idempotent and cheap: called from the dashboard render, so it must not do
// heavy work once the office is seeded.
export async function ensureSeed() {
  const officer = await ensureUser(OFFICER);

  for (const staff of DEMO_STAFF) {
    await ensureUser(staff);
  }

  const [filed] = await db.select({ total: count() }).from(cases);
  if (Number(filed?.total ?? 0) > 0) return officer;

  const seed = [
    {
      fileNo: "QDC/2026/0114",
      subject: "Mutation of plot 45, Jinnah Town",
      applicant: "Ghulam Muhammad Kakar",
      category: "property",
      status: "review",
      priority: "urgent",
      area: "Jinnah Town",
      dueOn: isoDay(3),
      notes: "Patwari report received. Verification of lineage certificate still pending.",
    },
    {
      fileNo: "QDC/2026/0118",
      subject: "Transfer certificate for shop No. 12, Juna Serai",
      applicant: "Noor Ahmed Baloch",
      category: "business",
      status: "notice",
      priority: "normal",
      area: "Taskas Road",
      dueOn: isoDay(7),
      notes: "Notice served to both parties. Objection memo awaited.",
    },
    {
      fileNo: "QDC/2026/0121",
      subject: "Police verification for passport, file 884/QT",
      applicant: "Sana Ullah",
      category: "police",
      status: "new",
      priority: "normal",
      area: "Cantt",
      dueOn: isoDay(12),
      notes: "Application received at Nazarat counter.",
    },
    {
      fileNo: "QDC/2026/0097",
      subject: "Housing scheme encroachment, Samungli Road",
      applicant: "Residents Action Committee",
      category: "court",
      status: "hearing",
      priority: "urgent",
      area: "Samungli Road",
      dueOn: isoDay(-2),
      notes: "Stay order from Civil Court IV. Spot visit postponed twice.",
    },
    {
      fileNo: "QDC/2026/0086",
      subject: "Government servant passage leave to abroad",
      applicant: "Ihsan Ullah Niazi",
      category: "leave",
      status: "closed",
      priority: "normal",
      area: "Satellite Town",
      dueOn: isoDay(-14),
      notes: "Cleared from accounts, NOC issued.",
    },
    {
      fileNo: "QDC/2026/0130",
      subject: "Missing person report (gumshuda) — Uzair, 19 yrs",
      applicant: "Abdul Rasheed",
      category: "gumshuda",
      status: "forwarded",
      priority: "urgent",
      area: "Hanna Road",
      dueOn: isoDay(1),
      notes: "Forwarded to SP (Investigation) with photo and CNIC copy.",
    },
  ];

  for (const entry of seed) {
    const [row] = await db
      .insert(cases)
      .values({ ...entry, officerId: officer?.id ?? null, filedOn: isoDay(-9) })
      .returning();

    if (!row) continue;

    await db.insert(caseLogs).values([
      {
        caseId: row.id,
        author: "Nazarat",
        body: "Application received and daily order number allotted.",
      },
      {
        caseId: row.id,
        author: officer?.name ?? "Section Officer",
        body: `Submitted to ${entry.area ?? "Quetta"} section for record check.`,
      },
    ]);
  }

  return officer;
}
