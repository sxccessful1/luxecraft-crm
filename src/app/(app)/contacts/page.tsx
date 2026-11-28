import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { leadSourceLabel, type Contact } from "@/lib/contacts";
import { formatPhone } from "@/lib/phone";
import { PageHeader } from "@/components/PageHeader";
import { signOut } from "@/app/login/actions";

// Strip characters that have special meaning in Supabase filter strings.
function cleanQuery(q: string) {
  return q.replace(/[,()%*\:"']/g, " ").trim().slice(0, 80);
}

export default async function ContactsPage({ searchParams }: PageProps<"/contacts">) {
  const { supabase } = await requireUser();
  const sp = await searchParams;
  const q = cleanQuery(typeof sp.q === "string" ? sp.q : "");

  let query = supabase
    .from("contacts")
    .select("id, name, phone, email, lead_source, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  if (q) {
    const digits = q.replace(/\D/g, "");
    const parts = [`name.ilike.%${q}%`, `email.ilike.%${q}%`, `address.ilike.%${q}%`];
    if (digits.length >= 3) parts.push(`phone.ilike.%${digits}%`);
    query = query.or(parts.join(","));
  }

  const { data, error } = await query;
  const contacts = (data ?? []) as Pick<Contact, "id" | "name" | "phone" | "email" | "lead_source">[];

  return (
    <>
      <PageHeader
        title="Contacts"
        right={
          <form action={signOut}>
            <button type="submit" className="min-h-12 px-2 text-sm font-medium text-gray-500">Sign out</button>
          </form>
        }
      />
      <div className="space-y-4 px-4 pt-4">
        <Link href="/contacts/new" className="btn-primary w-full">+ New contact</Link>

        <form role="search">
          <input name="q" type="search" defaultValue={q} placeholder="Search name, phone, email" className="field" aria-label="Search contacts" />
        </form>

        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-red-700">Couldn&apos;t load contacts. Pull down to refresh.</p>}

        {!error && contacts.length === 0 && (
          <p className="py-12 text-center text-gray-500">
            {q ? "No contacts match that search." : "No contacts yet. Tap “+ New contact” to add your first one."}
          </p>
        )}

        <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200">
          {contacts.map((c) => (
            <li key={c.id}>
              <Link href={`/contacts/${c.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 active:bg-gray-50">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold text-gray-900">{c.name}</p>
                  <p className="truncate text-sm text-gray-500">{formatPhone(c.phone) || c.email || "No phone or email"}</p>
                </div>
                <span className="shrink-0 rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
                  {leadSourceLabel(c.lead_source)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
