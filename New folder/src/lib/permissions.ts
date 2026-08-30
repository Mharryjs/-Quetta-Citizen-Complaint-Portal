import { getCurrentUser } from "@/lib/auth";

export type Actor = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

// Only a signed-in officer may change the fate of a file. Everyone signed in
// can read the register and write on the diary, which is how a real Nazarat
// counter behaves.
export async function requireUser() {
  return getCurrentUser();
}

export function isOfficer(user: Actor | null) {
  return user?.role === "officer" && user.active !== false;
}
