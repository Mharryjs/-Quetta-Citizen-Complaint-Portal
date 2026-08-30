"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { initials } from "@/lib/format";
import { FileIcon, PeopleIcon, StampIcon } from "@/components/icons";

export type ShellUser = {
  id: number;
  name: string;
  email: string;
  role: string | null;
  section: string | null;
};

const NAV = [
  { href: "/dashboard", label: "Files", icon: FileIcon },
  { href: "/staff", label: "Staff", icon: PeopleIcon },
  { href: "/account", label: "Account", icon: StampIcon },
];

const ROLES: Record<string, string> = {
  officer: "Section Officer",
  staff: "Office Staff",
  clerk: "Head Clerk",
};

// Rendered only after mount — a server-rendered clock would not match the
// browser's own Karachi time and React would complain about hydration.
function CounterClock() {
  const [now, setNow] = useState("");

  useEffect(() => {
    const tick = () =>
      setNow(
        new Intl.DateTimeFormat("en-GB", {
          weekday: "short",
          day: "2-digit",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
          timeZone: "Asia/Karachi",
        }).format(new Date()),
      );
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  if (!now) return null;
  return <p className="text-xs text-muted">{now} · PKT</p>;
}

export function LogoutButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  return (
    <button
      type="button"
      disabled={busy}
      className={`min-h-11 rounded-xl border border-line bg-white px-3.5 text-sm font-medium text-ink active:scale-[0.99] disabled:opacity-60 ${className}`}
      onClick={async () => {
        setBusy(true);
        await fetch("/api/auth/logout", { method: "POST" });
        router.replace("/");
        router.refresh();
      }}
    >
      {busy ? "Signing out…" : "Logout"}
    </button>
  );
}

export default function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const title = NAV.find((n) => pathname.startsWith(n.href))?.label ?? "Record Room";

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr] xl:grid-cols-[17rem_1fr]">
      {/* Desktop / big tablet rail */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-card px-4 py-6 lg:flex">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-leaf text-[0.95rem] font-bold text-white">
            QR
          </span>
          <span className="leading-tight">
            <span className="block text-[0.95rem] font-semibold">Record Room</span>
            <span className="block text-xs text-muted">Quetta</span>
          </span>
        </Link>

        <nav className="mt-8 flex flex-col gap-1">
          {NAV.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${
                  active ? "bg-leaf-soft text-leaf" : "text-muted hover:bg-paper"
                }`}
              >
                <item.icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto rounded-xl border border-line bg-paper p-3 text-xs">
          <p className="font-semibold text-ink">{user.name}</p>
          <p className="mt-0.5 text-muted">{ROLES[user.role ?? "staff"] ?? user.role}</p>
          <p className="mt-1 break-words text-muted">{user.section ?? "Record Room"}</p>
          <LogoutButton className="mt-3 w-full" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
          {/* Keeps the header inside the notch on phones */}
          <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 pt-[max(0.6rem,env(safe-area-inset-top))] pb-2 sm:px-6">
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-serif text-lg font-semibold sm:text-xl">{title}</h1>
              <CounterClock />
            </div>
            <Link
              href="/account"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-leaf text-sm font-semibold text-white lg:hidden"
              aria-label="Account"
            >
              {initials(user.name)}
            </Link>
            <LogoutButton className="hidden shrink-0 lg:inline-flex" />
          </div>
        </header>

        {/* min-w-0 stops a long file subject from stretching the grid on mobile */}
        <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 pt-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Phone nav: fixed, thumb-reachable, safe-area aware */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <ul className="mx-auto flex max-w-md items-stretch">
          {NAV.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <li key={item.href} className="flex-1">
                <Link
                  href={item.href}
                  className={`mx-1 flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[0.7rem] font-medium transition ${
                    active ? "bg-leaf-soft text-leaf" : "text-muted"
                  }`}
                >
                  <item.icon className="h-[1.15rem] w-[1.15rem]" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
