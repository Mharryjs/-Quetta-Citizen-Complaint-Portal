"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SECTIONS } from "@/lib/office";

type Tab = "login" | "signup";
type Errors = Record<string, string>;

const EMPTY_SIGNUP = {
  name: "",
  email: "",
  phone: "",
  cnic: "",
  password: "",
  section: SECTIONS[0],
  role: "staff",
  officeCode: "",
};

const EMPTY_LOGIN = { email: "", password: "" };

async function postJson(url: string, payload: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export default function AuthPanel({ officerEmail }: { officerEmail: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("login");
  const [login, setLogin] = useState(EMPTY_LOGIN);
  const [signup, setSignup] = useState(EMPTY_SIGNUP);
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  function swap(next: Tab) {
    setTab(next);
    setErrors({});
    setNotice("");
  }

  async function submitLogin(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    setNotice("");

    const { ok, data } = await postJson("/api/auth/login", login);
    setBusy(false);

    if (!ok) {
      setErrors(data.fieldErrors ?? {});
      setNotice(data.error ?? "Login nahi hua");
      return;
    }
    router.replace("/dashboard");
    router.refresh();
  }

  async function submitSignup(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    setNotice("");

    const { ok, data } = await postJson("/api/auth/signup", signup);
    setBusy(false);

    if (!ok) {
      setErrors(data.fieldErrors ?? {});
      setNotice(data.error ?? "Account nahi bana");
      return;
    }

    setNotice(`${data.user.name} — account ban gaya. Dashboard khol rahe hain…`);
    router.replace("/dashboard");
    router.refresh();
  }

  const label = "text-[0.8rem] font-medium text-muted";
  const input = "field";

  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-6xl grid-cols-1 gap-0 lg:grid-cols-[1.05fr_1fr]">
      {/* Office card — sits on top on phones, becomes the left panel on wide screens */}
      <section className="flex flex-col justify-between gap-8 bg-leaf px-5 py-8 text-white sm:px-8 lg:py-12">
        <div>
          <p className="text-[0.7rem] font-semibold tracking-[0.22em] uppercase opacity-80">
            Deputy Commissioner Office
          </p>
          <h1 className="mt-3 font-serif text-[clamp(1.9rem,7vw,3.1rem)] leading-[1.08] font-semibold">
            Zilqadri Record Room
            <span className="mt-1 block text-[clamp(1.05rem,3.6vw,1.4rem)] font-normal opacity-90">
              Quetta, Balochistan
            </span>
          </h1>
          <p className="mt-4 max-w-md text-[0.95rem] leading-relaxed opacity-90">
            File register, section movements aur notice — sab ek jagah. Phone pe chhota screen
            layout, tablet pe do column, desk pe poora register.
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[0.85rem] sm:max-w-md">
          <div>
            <dt className="opacity-70">Counter timing</dt>
            <dd className="font-medium">09:00 – 17:00 (PKT)</dd>
          </div>
          <div>
            <dt className="opacity-70">Office</dt>
            <dd className="font-medium">Jinnah Road, Quetta</dd>
          </div>
          <div>
            <dt className="opacity-70">Section</dt>
            <dd className="font-medium">Record Room / Nazarat</dd>
          </div>
          <div>
            <dt className="opacity-70">Help</dt>
            <dd className="font-medium break-words">081-2xxxxxx</dd>
          </div>
        </dl>
      </section>

      {/* Forms */}
      <section className="px-4 py-8 sm:px-8 lg:py-12">
        <div className="mx-auto w-full max-w-md rounded-2xl border border-line bg-card p-5 shadow-[0_18px_45px_-25px_rgba(23,36,29,0.35)] sm:p-7">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-paper p-1">
            {(["login", "signup"] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => swap(key)}
                aria-pressed={tab === key}
                className={`min-h-11 rounded-lg text-sm font-semibold transition ${
                  tab === key ? "bg-leaf text-white shadow-sm" : "text-muted"
                }`}
              >
                {key === "login" ? "Officer Login" : "Naya Account"}
              </button>
            ))}
          </div>

          {notice ? (
            <p
              role="status"
              className="mt-4 rounded-lg border border-leaf/30 bg-leaf-soft px-3 py-2 text-sm text-leaf"
            >
              {notice}
            </p>
          ) : null}

          {tab === "login" ? (
            <form onSubmit={submitLogin} className="mt-5 flex flex-col gap-4" noValidate>
              <div>
                <label className={label} htmlFor="login-email">
                  Email
                </label>
                <input
                  id="login-email"
                  className={`${input} mt-1 ${errors.email ? "border-clay" : ""}`}
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  placeholder={officerEmail}
                  value={login.email}
                  onChange={(e) => setLogin({ ...login, email: e.target.value })}
                />
              </div>
              <div>
                <label className={label} htmlFor="login-password">
                  Password
                </label>
                <input
                  id="login-password"
                  className={`${input} mt-1 ${errors.password ? "border-clay" : ""}`}
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={login.password}
                  onChange={(e) => setLogin({ ...login, password: e.target.value })}
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="min-h-12 w-full rounded-xl bg-leaf px-4 text-[0.95rem] font-semibold text-white transition active:scale-[0.99] disabled:opacity-60"
              >
                {busy ? "Check ho raha hai…" : "Login karein"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLogin({ email: officerEmail, password: "sh@hryar123" });
                  setNotice("");
                  setErrors({});
                }}
                className="min-h-10 w-full rounded-xl border border-line bg-white px-4 text-sm text-muted"
              >
                Is office ke officer ki details bhar dein
              </button>
            </form>
          ) : (
            <form onSubmit={submitSignup} className="mt-5 flex flex-col gap-4" noValidate>
              <div>
                <label className={label} htmlFor="su-name">
                  Poora naam
                </label>
                <input
                  id="su-name"
                  className={`${input} mt-1 ${errors.name ? "border-clay" : ""}`}
                  value={signup.name}
                  autoComplete="name"
                  onChange={(e) => setSignup({ ...signup, name: e.target.value })}
                />
                {errors.name ? <p className="mt-1 text-xs text-clay">{errors.name}</p> : null}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={label} htmlFor="su-email">
                    Email
                  </label>
                  <input
                    id="su-email"
                    className={`${input} mt-1 ${errors.email ? "border-clay" : ""}`}
                    type="email"
                    inputMode="email"
                    value={signup.email}
                    onChange={(e) => setSignup({ ...signup, email: e.target.value })}
                  />
                  {errors.email ? <p className="mt-1 text-xs text-clay">{errors.email}</p> : null}
                </div>
                <div>
                  <label className={label} htmlFor="su-password">
                    Password
                  </label>
                  <input
                    id="su-password"
                    className={`${input} mt-1 ${errors.password ? "border-clay" : ""}`}
                    type="password"
                    autoComplete="new-password"
                    value={signup.password}
                    onChange={(e) => setSignup({ ...signup, password: e.target.value })}
                  />
                  {errors.password ? (
                    <p className="mt-1 text-xs text-clay">{errors.password}</p>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={label} htmlFor="su-phone">
                    Mobile (optional)
                  </label>
                  <input
                    id="su-phone"
                    className={`${input} mt-1 ${errors.phone ? "border-clay" : ""}`}
                    type="tel"
                    inputMode="tel"
                    placeholder="0345-1234567"
                    value={signup.phone}
                    onChange={(e) => setSignup({ ...signup, phone: e.target.value })}
                  />
                  {errors.phone ? <p className="mt-1 text-xs text-clay">{errors.phone}</p> : null}
                </div>
                <div>
                  <label className={label} htmlFor="su-cnic">
                    CNIC (optional)
                  </label>
                  <input
                    id="su-cnic"
                    className={`${input} mt-1 ${errors.cnic ? "border-clay" : ""}`}
                    inputMode="numeric"
                    placeholder="34001-1234567-8"
                    value={signup.cnic}
                    onChange={(e) => setSignup({ ...signup, cnic: e.target.value })}
                  />
                  {errors.cnic ? <p className="mt-1 text-xs text-clay">{errors.cnic}</p> : null}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={label} htmlFor="su-section">
                    Section
                  </label>
                  <select
                    id="su-section"
                    className={`${input} mt-1`}
                    value={signup.section}
                    onChange={(e) => setSignup({ ...signup, section: e.target.value })}
                  >
                    {SECTIONS.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={label} htmlFor="su-role">
                    Post
                  </label>
                  <select
                    id="su-role"
                    className={`${input} mt-1`}
                    value={signup.role}
                    onChange={(e) => setSignup({ ...signup, role: e.target.value })}
                  >
                    <option value="staff">Staff</option>
                    <option value="clerk">Head Clerk</option>
                    <option value="officer">Section Officer</option>
                  </select>
                </div>
              </div>

              {signup.role === "officer" ? (
                <div>
                  <label className={label} htmlFor="su-code">
                    Officer joining code
                  </label>
                  <input
                    id="su-code"
                    className={`${input} mt-1 ${errors.officeCode ? "border-clay" : ""}`}
                    placeholder="QUETTA-DC-2026"
                    value={signup.officeCode}
                    onChange={(e) => setSignup({ ...signup, officeCode: e.target.value })}
                  />
                  <p className="mt-1 text-xs text-muted">
                    Section memo par chhapa hua code. Iske baghair account staff me banega.
                  </p>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={busy}
                className="min-h-12 w-full rounded-xl bg-leaf px-4 text-[0.95rem] font-semibold text-white transition active:scale-[0.99] disabled:opacity-60"
              >
                {busy ? "Record ban raha hai…" : "Register karein"}
              </button>
              <p className="text-center text-xs text-muted">
                POST /api/auth/signup — data seedha Postgres table <code>users</code> me jata hai.
              </p>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
