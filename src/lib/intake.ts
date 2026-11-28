import { normalizePhone } from "./phone";
import { TIME_ZONE } from "./dates";

/** What the Make scenario sends for each Meta lead. Every field is optional text. */
export type MetaLeadBody = {
  lead_id?: unknown;
  created_time?: unknown;
  full_name?: unknown;
  phone?: unknown;
  email?: unknown;
  vehicle?: unknown;
  timeline?: unknown;
  zip?: unknown;
  campaign?: unknown;
  service?: unknown;
};

export type IntakeLead = {
  externalId: string | null;
  name: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  service: string;
  notes: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_SERVICE = "Ceramic coating";

function str(v: unknown, max = 300): string | null {
  if (typeof v !== "string" && typeof v !== "number") return null;
  const s = String(v).replace(/\s+/g, " ").trim();
  return s ? s.slice(0, max) : null;
}

function submittedAt(v: unknown): string | null {
  const s = str(v);
  if (!s) return null;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleString("en-US", {
    timeZone: TIME_ZONE,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export type IntakeParse = { ok: true; lead: IntakeLead } | { ok: false; error: string };

/** Turn Make's JSON into a clean lead. Unknown or messy values are dropped, not trusted. */
export function parseMetaLead(body: unknown): IntakeParse {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { ok: false, error: "Expected a JSON object." };
  const b = body as MetaLeadBody;

  const name = str(b.full_name, 120);
  const rawPhone = str(b.phone, 40);
  const phone = normalizePhone(rawPhone);
  const rawEmail = str(b.email, 200);
  const email = rawEmail && EMAIL_RE.test(rawEmail) ? rawEmail.toLowerCase() : null;
  if (!name && !phone && !email) return { ok: false, error: "Lead has no name, phone or email." };

  const zip = str(b.zip, 20);
  const notes = [
    `Meta lead${str(b.campaign) ? ` · ${str(b.campaign)}` : ""}`,
    str(b.vehicle) && `Vehicle: ${str(b.vehicle)}`,
    str(b.timeline) && `Timeline: ${str(b.timeline)}`,
    zip && `Zip: ${zip}`,
    rawPhone && !phone && `Phone as typed: ${rawPhone}`,
    rawEmail && !email && `Email as typed: ${rawEmail}`,
    submittedAt(b.created_time) && `Submitted: ${submittedAt(b.created_time)}`,
  ]
    .filter(Boolean)
    .join("\n");

  return {
    ok: true,
    lead: {
      externalId: str(b.lead_id, 100),
      name,
      phone,
      email,
      address: zip,
      service: str(b.service, 120) ?? DEFAULT_SERVICE,
      notes,
    },
  };
}

/**
 * Make sends form fields (it encodes special characters itself); JSON is also
 * accepted. Returns undefined when the body can't be read.
 */
export function readBody(raw: string, contentType: string | null): unknown {
  if ((contentType ?? "").toLowerCase().includes("application/x-www-form-urlencoded")) {
    return Object.fromEntries(new URLSearchParams(raw));
  }
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/** Read "Authorization: Bearer <secret>". */
export function bearerToken(header: string | null): string | null {
  if (!header) return null;
  const m = /^Bearer\s+(\S+)$/i.exec(header.trim());
  return m ? m[1] : null;
}
