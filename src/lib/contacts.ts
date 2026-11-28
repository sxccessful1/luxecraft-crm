import { normalizePhone } from "./phone";

export const LEAD_SOURCES = [
  { value: "meta", label: "Meta" },
  { value: "referral", label: "Referral" },
  { value: "google", label: "Google" },
  { value: "other", label: "Other" },
] as const;

export type LeadSource = (typeof LEAD_SOURCES)[number]["value"];

export type Contact = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  lead_source: LeadSource;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type ContactInput = Pick<Contact, "name" | "phone" | "email" | "address" | "lead_source" | "notes">;

export function leadSourceLabel(value: string): string {
  return LEAD_SOURCES.find((s) => s.value === value)?.label ?? "Other";
}

function text(form: FormData, key: string): string | null {
  const v = form.get(key);
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t ? t : null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ParseResult = { ok: true; data: ContactInput } | { ok: false; error: string };

/** Read and check the contact form. Plain-English error messages. */
export function parseContactForm(form: FormData): ParseResult {
  const name = text(form, "name");
  if (!name) return { ok: false, error: "Please enter a name." };

  const rawPhone = text(form, "phone");
  const phone = normalizePhone(rawPhone);
  if (rawPhone && !phone) return { ok: false, error: "That phone number doesn't look right. Use 10 digits." };

  const email = text(form, "email");
  if (email && !EMAIL_RE.test(email)) return { ok: false, error: "That email doesn't look right." };

  const source = text(form, "lead_source") ?? "other";
  if (!LEAD_SOURCES.some((s) => s.value === source)) return { ok: false, error: "Pick a lead source." };

  return {
    ok: true,
    data: {
      name,
      phone,
      email: email ? email.toLowerCase() : null,
      address: text(form, "address"),
      lead_source: source as LeadSource,
      notes: text(form, "notes"),
    },
  };
}
