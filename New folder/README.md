# Record Room — Quetta (Zilqadri Record Room)

File register for the Deputy Commissioner office, Quetta. Nazarat counter staff register an
application, the section officer moves it forward, everybody reads it from a phone.
Next.js 16 (App Router) + Drizzle + Postgres. No ORM magic beyond a few selects.

## Login

Officer (seeded automatically on an empty database):

```
shahryar@gmail.com / sh@hryar123
```

Anything else goes through the sign-up form on `/`. New accounts come out as `staff` and can
register files but cannot change status — only the officer's pen moves a file forward.

## Endpoints

### POST /api/auth/signup

This is the one that matters for the backend. Body (JSON):

```json
{
  "name": "Naseer Kakar",
  "email": "naseer@example.com",
  "phone": "0346-1122334",
  "cnic": "34403-1112223-4",
  "password": "quetta123",
  "section": "Nazarat",
  "role": "staff",
  "officeCode": ""
}
```

Rules the route enforces (`src/app/api/auth/signup/route.ts`):

- `name` ≥ 3 chars, `email` must look like an email, `password` ≥ 8 chars
- `phone` optional, but if present must match `03XX-XXXXXXX` / `+92 3XX XXXXXXX`
- `cnic` optional, but if present must match `#####-#######-#`
- `role` is `staff` or `clerk`. `officer` is accepted only with the joining code from the
  section memo (`OFFICE_JOIN_CODE`, default `QUETTA-DC-2026`) — otherwise 403
- duplicate email → 409

Password is scrypt-hashed with a per-row salt (`s2$<salt>$<hash>`, node:crypto, no native
dependency) and stored in `users.password_hash`. The new user is signed in on the spot: a row
lands in `sessions` and an httpOnly `qdc_session` cookie comes back on the response.

Responses:

```
201 {"user":{"id":6,"name":"...","email":"...","role":"staff","section":"...","active":true},"notice":"..."}
409 {"error":"Yeh email pehle se register hai","fieldErrors":{"email":"Already registered"}}
422 {"error":"Check the form","fieldErrors":{"password":"Kam az kam 8 characters"}}
```

`fieldErrors` keys match the form inputs so the phone UI can put the message under the right
box instead of shouting a single error banner.

### The rest

| Method | Path | Does what |
| --- | --- | --- |
| POST | `/api/auth/login` | checks scrypt hash, starts session |
| POST | `/api/auth/logout` | deletes session row, clears cookie |
| GET | `/api/auth/me` | current user or 401 |
| GET | `/api/cases` | last 100 files |
| POST | `/api/cases` | register a file, `QDC/<year>/<n>` number is assigned after insert |
| PATCH | `/api/cases/:id` | status (officer only), priority, due date, notes |
| POST | `/api/cases/:id/notes` | one row in the movement history |
| DELETE | `/api/cases/:id` | officer only |
| PATCH | `/api/users/:id` | officer pauses / un-pauses an account (`active` flag) |

Every write route rejects `active: false` with 403, so a paused phone can still read the
register but nothing gets saved.

## Tables

`src/db/schema.ts` → pushed with `npx drizzle-kit push`.

- `users` — name, email (unique), phone, cnic, role, section, password_hash, active
- `sessions` — token pk, user_id, expires_at. Cookie holds the token, nothing is signed
- `cases` — file_no (unique), subject, applicant, category, status, priority, area,
  officer_id → users, filed_on, due_on, notes, closed_at
- `case_logs` — the movement history under a file, cascades with the case

Dates: `filed_on` / `due_on` are `date` columns and are read with a `::text` cast. Letting pg
turn them into JS `Date` objects is how a Quetta morning becomes the previous night on a phone
whose clock is somewhere else. Same reason `src/lib/format.ts` pins bare dates to local noon
before formatting in `Asia/Karachi`.

## Screens

- `/` — login + sign-up, split panel on desktop, stacked on phone
- `/dashboard` — stat tiles, search, status rail, file cards, "Naya file" bottom sheet
- `/cases/[id]` — one file: order sheet (officer), notes, movement history
- `/staff` — everyone who signed up; officer can pause or resume here
- `/account` — own details, assigned files, logout

## Phone / tablet notes

Everything is mobile-first because that is what the counter actually uses:

- `viewport-fit=cover` plus `env(safe-area-inset-*)` on the header and the bottom nav, so the
  notch and the home strip do not eat the tabs
- `min-h-dvh` instead of `100vh` so the URL bar on Chrome Android / iOS Safari does not cause
  the jump
- bottom nav under `lg`, sidebar from `lg` up; primary action becomes a floating button on the
  phone and a normal button from `sm`
- every tap target is at least `min-h-11` (44px)
- inputs are forced to 16px so iOS does not auto-zoom on focus; `overflow-wrap: anywhere`
  stops long emails and file subjects from pushing the page sideways
- `touch-action: manipulation` on everything to kill the 300ms double-tap zoom
- file list is a 1 / 2 / 3 column card grid (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-3`) — the
  tablet portrait width, which is where the old layout used to break, now gets 2 columns
- the staff register is cards under `lg` and a real table from `lg` up, inside `overflow-x-auto`
  with a `min-w-[46rem]` so the table can scroll instead of squeezing the columns
- filter chips scroll horizontally in a scrollbar-less rail on phones and sit inline on tablet
- the modal is a bottom sheet on phone (`items-end`, rounded top corners, `max-h-[92dvh]` with
  `overscroll-contain`) and a centred dialog from `sm`

## Running it

```bash
npm install
npx drizzle-kit push     # creates the four tables
npm run dev
```

`DATABASE_URL` comes from `.env`. `ensureSeed()` runs on the landing page, login and every
guarded page: it creates the officer account, three staff accounts and six sample Quetta files
if the tables are empty. It is a couple of indexed selects once the data exists, so calling it
per request is fine and means a fresh sandbox still has a working login.

`OFFICE_JOIN_CODE` env var changes the officer joining code. Nothing else needs configuring.
