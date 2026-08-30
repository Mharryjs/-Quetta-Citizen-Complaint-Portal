import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, startSession } from "@/lib/auth";
import {
  CNIC_RE,
  EMAIL_RE,
  MIN_PASSWORD,
  PHONE_RE,
  formatCnic,
  formatPhone,
} from "@/lib/office";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Officer accounts are not handed out on a public form. This code is printed
// on the section memo, so the counter staff can upgrade themselves.
const OFFICE_CODE = process.env.OFFICE_JOIN_CODE ?? "QUETTA-DC-2026";

type FieldErrors = Record<string, string>;

function validate(body: Record<string, unknown>) {
  const errors: FieldErrors = {};
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const phone = String(body.phone ?? "").trim();
  const cnic = String(body.cnic ?? "").trim();

  if (name.length < 3) errors.name = "Poora naam likhein (min 3 letters)";
  else if (name.length > 80) errors.name = "Naam 80 characters se zyada nahi ho sakta";

  if (!EMAIL_RE.test(email)) errors.email = "Sahi email address dein";
  if (password.length < MIN_PASSWORD) errors.password = `Kam az kam ${MIN_PASSWORD} characters`;
  if (phone && !PHONE_RE.test(phone)) errors.phone = "Format: 03XX-XXXXXXX";
  if (cnic && !CNIC_RE.test(cnic)) errors.cnic = "Format: 34001-1234567-8";

  const role = String(body.role ?? "staff");
  if (!["staff", "clerk", "officer"].includes(role)) errors.role = "Unknown role";

  return { errors, name, email, password, phone, cnic, role };
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "JSON body is required" }, { status: 400 });
  }

  const { errors, name, email, password, phone, cnic, role } = validate(body as Record<string, unknown>);
  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ error: "Check the form", fieldErrors: errors }, { status: 422 });
  }

  // Anyone can sign up, but the officer chair needs the code on the memo.
  let finalRole = role;
  if (role === "officer") {
    const code = String(body.officeCode ?? "").trim().toUpperCase();
    if (code !== OFFICE_CODE.toUpperCase()) {
      return NextResponse.json(
        { error: "Officer code ghalat hai", fieldErrors: { officeCode: "Joining code nahi mila" } },
        { status: 403 },
      );
    }
  } else {
    finalRole = "staff";
  }

  const [taken] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (taken) {
    return NextResponse.json(
      { error: "Yeh email pehle se register hai", fieldErrors: { email: "Already registered" } },
      { status: 409 },
    );
  }

  const [created] = await db
    .insert(users)
    .values({
      name,
      email,
      role: finalRole,
      // Sign-up hands out a working account straight away. The officer can
      // still pause somebody later from the staff list (active = false).
      active: true,
      section: String(body.section ?? "").trim() || "Record Room",
      phone: phone ? formatPhone(phone) : null,
      cnic: cnic ? formatCnic(cnic) : null,
      passwordHash: hashPassword(password),
    })
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      section: users.section,
      active: users.active,
    });

  // Sign them straight in so the phone user does not have to type the password twice.
  await startSession(created.id);

  return NextResponse.json(
    {
      user: created,
      notice:
        finalRole === "officer"
          ? "Officer account ban gaya — aap status likh sakte hain."
          : "Account ban gaya. Aap file register kar sakte hain, status officer likhega.",
    },
    { status: 201 },
  );
}
