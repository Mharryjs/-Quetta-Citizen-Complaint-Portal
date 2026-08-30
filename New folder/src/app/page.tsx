import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed, OFFICER } from "@/db/seed";
import AuthPanel from "@/components/AuthPanel";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  // Login details have to work even on an empty database, so the officer row
  // is created here rather than in a one-off migration script.
  await ensureSeed();

  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return <AuthPanel officerEmail={OFFICER.email} />;
}
