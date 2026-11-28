import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { bearerToken, parseMetaLead, readBody } from "@/lib/intake";

// Called by the Make scenario "LuxeCraft Speed to Lead" for each new Meta lead.
// The shared secret is checked inside the database function (only its hash is stored there).

const MAX_BODY_BYTES = 20_000;

function reply(status: number, body: Record<string, unknown>) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const secret = bearerToken(request.headers.get("authorization"));
  if (!secret || secret.length < 32 || secret.length > 200) return reply(401, { error: "unauthorized" });

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return reply(413, { error: "too large" });

  const body = readBody(raw, request.headers.get("content-type"));
  if (body === undefined) return reply(400, { error: "Body must be JSON or form fields." });

  const parsed = parseMetaLead(body);
  if (!parsed.ok) return reply(400, { error: parsed.error });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return reply(500, { error: "not configured" });

  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { lead } = parsed;
  const { data, error } = await supabase.rpc("intake_lead", {
    p_secret: secret,
    p_external_id: lead.externalId,
    p_name: lead.name,
    p_phone: lead.phone,
    p_email: lead.email,
    p_address: lead.address,
    p_service: lead.service,
    p_notes: lead.notes,
  });

  if (error) {
    if (error.code === "28000") return reply(401, { error: "unauthorized" });
    if (error.code === "22023") return reply(400, { error: "Lead has no name, phone or email." });
    console.error("intake_lead failed", error.code, error.message);
    return reply(500, { error: "Couldn't save the lead." });
  }

  return reply(200, data as Record<string, unknown>);
}

export function GET() {
  return reply(405, { error: "Use POST." });
}
