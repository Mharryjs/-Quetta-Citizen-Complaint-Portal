// Field rules for the sign-up form. Kept in one place because the browser and
// the API route have to agree on what "valid" means.
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

// Accepts 0300-1234567, +92 300 1234567, 03451234567
export const PHONE_RE = /^(?:\+92|0)?3\d{2}[-\s]?\d{7}$/;

// 34001-1234567-8 (the NADRA form). Dashes optional on input.
export const CNIC_RE = /^\d{5}-?\d{7}-?\d$/;

export const MIN_PASSWORD = 8;

export function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

export function formatPhone(value: string) {
  const d = digitsOnly(value).replace(/^0/, "").replace(/^92/, "");
  if (d.length !== 11) return value.trim();
  return `0${d.slice(0, 3)}-${d.slice(3)}`;
}

export function formatCnic(value: string) {
  const d = digitsOnly(value);
  if (d.length !== 13) return value.trim();
  return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`;
}

// Quetta city areas + the tehsils that come to the district office.
export const AREAS = [
  "Jinnah Town",
  "Cantt",
  "Satellite Town",
  "Samungli Road",
  "Jail Road",
  "Hanna Road",
  "Miri Road",
  "Amri Karez",
  "Sitara Lines",
  "Taskas Road",
  "Pishar",
  "Nawabad",
];

export const CATEGORIES = [
  { value: "property", label: "Property / Mutation" },
  { value: "leave", label: "Leave & Passage" },
  { value: "police", label: "Police Verification" },
  { value: "business", label: "Business Registration" },
  { value: "court", label: "Court / Litigation" },
  { value: "gumshuda", label: "Gumshuda Report" },
  { value: "general", label: "General Application" },
];

export const STATUSES = [
  { value: "new", label: "Naya File", tone: "info" },
  { value: "review", label: "Section Review", tone: "warn" },
  { value: "notice", label: "Notice Issued", tone: "warn" },
  { value: "hearing", label: "Hearing", tone: "warn" },
  { value: "forwarded", label: "To Deputy Commissioner", tone: "info" },
  { value: "closed", label: "Disposed", tone: "ok" },
  { value: "objection", label: "Objection", tone: "bad" },
] as const;

export type StatusValue = (typeof STATUSES)[number]["value"];

export const SECTIONS = [
  "Record Room",
  "Revenue Section",
  "General Administration",
  "Police Lines",
  "Nazarat",
  "IT & Records",
];
