// Postgres hands us text like "2026-08-30 19:59:38.123456+00" when a column is
// cast with ::text. Date() does not like that, so everything goes through here.
function toDate(value: Date | string): Date {
  if (value instanceof Date) return value;
  let text = value.trim();
  if (text.includes(" ")) text = text.replace(" ", "T");
  // "+00" / "-05" are not a valid ISO offset, they need the minutes part
  text = text.replace(/([+-]\d{2})$/, "$1:00");
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

// A "date" column is a calendar day. Parsing it as UTC midnight is what makes a
// Quetta date show up as the previous night on a phone in another timezone,
// so we pin it to local noon first.
export function pakDate(value: Date | string) {
  const text = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())
    ? new Date(`${value.trim()}T12:00:00`)
    : toDate(value);

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Karachi",
  }).format(text);
}

export function pakDateTime(value: Date | string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Karachi",
  }).format(toDate(value));
}

export function timeAgo(value: Date | string) {
  const then = toDate(value).getTime();
  const mins = Math.max(0, Math.round((Date.now() - then) / 60_000));
  if (mins < 60) return mins <= 1 ? "abhi" : `${mins} minute pehle`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} ghante pehle`;
  const days = Math.round(hours / 24);
  return days <= 1 ? "kal" : `${days} din pehle`;
}

// Days left against today in Karachi time. Negative means already late.
export function daysUntil(isoDate: string | null) {
  if (!isoDate) return null;
  const today = new Date(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date()),
  );
  const target = new Date(`${isoDate.slice(0, 10)}T00:00:00`);
  const diff = Math.round((target.getTime() - today.getTime()) / 86_400_000);
  return Number.isNaN(diff) ? null : diff;
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}
