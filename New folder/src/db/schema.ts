import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

// Office staff. `officer` accounts can move files, `staff` / `clerk` accounts
// come from the public sign-up form and wait for approval.
export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    cnic: text("cnic"),
    role: text("role").notNull().default("staff"),
    section: text("section"),
    passwordHash: text("password_hash").notNull(),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("users_email_uq").on(t.email)],
);

// Plain DB-backed sessions. A token row that expires is enough here, no need
// for a signing library until we actually have a second service to trust.
export const sessions = pgTable(
  "sessions",
  {
    token: text("token").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

// The file register (case diary) of the district office.
export const cases = pgTable(
  "cases",
  {
    id: serial("id").primaryKey(),
    fileNo: text("file_no").notNull(),
    subject: text("subject").notNull(),
    applicant: text("applicant"),
    category: text("category").notNull().default("general"),
    status: text("status").notNull().default("new"),
    priority: text("priority").notNull().default("normal"),
    area: text("area"),
    officerId: integer("officer_id").references(() => users.id, { onDelete: "set null" }),
    filedOn: date("filed_on").notNull().defaultNow(),
    dueOn: date("due_on"),
    notes: text("notes"),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("cases_file_no_uq").on(t.fileNo),
    index("cases_status_idx").on(t.status),
    index("cases_officer_idx").on(t.officerId),
  ],
);

// Small audit trail under each file so the officer's order is not lost.
export const caseLogs = pgTable(
  "case_logs",
  {
    id: serial("id").primaryKey(),
    caseId: integer("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    author: text("author").notNull(),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("case_logs_case_idx").on(t.caseId)],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type CaseRow = typeof cases.$inferSelect;
export type CaseLogRow = typeof caseLogs.$inferSelect;
