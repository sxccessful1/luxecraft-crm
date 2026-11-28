import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { leadSourceLabel, type Contact } from "@/lib/contacts";
import { formatPhone } from "@/lib/phone";
import { vehicleLabel, type Vehicle } from "@/lib/vehicles";
import { formatMoney, stageLabel, type Job } from "@/lib/jobs";
import { formatDay } from "@/lib/dates";
import { PageHeader } from "@/components/PageHeader";
import { DeleteButton } from "@/components/DeleteButton";
import { deleteContact } from "../actions";

export default async function ContactProfilePage({ params }: PageProps<"/contacts/[id]">) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const [{ data }, { data: vehicleRows }, { data: jobRows }] = await Promise.all([
    supabase.from("contacts").select("*").eq("id", id).maybeSingle(),
    supabase.from("vehicles").select("*").eq("contact_id", id).order("created_at", { ascending: true }),
    supabase.from("jobs").select("*").eq("contact_id", id).order("created_at", { ascending: false }),
  ]);
  if (!data) notFound();
  const c = data as Contact;
  const vehicles = (vehicleRows ?? []) as Vehicle[];
  const jobs = (jobRows ?? []) as Job[];

  const mapsHref = c.address ? `https://maps.google.com/?q=${encodeURIComponent(c.address)}` : null;
  const added = new Date(c.created_at).toLocaleDateString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric" });

  return (
    <>
      <PageHeader title={c.name} backHref="/contacts" right={<Link href={`/contacts/${id}/edit`} className="min-h-12 px-2 py-3 font-semibold text-accent">Edit</Link>} />
      <div className="space-y-6 px-4 pt-4">
        {(c.phone || c.email) && (
          <div className="grid grid-cols-3 gap-2">
            {c.phone && <a href={`tel:${c.phone}`} className="btn-primary">Call</a>}
            {c.phone && <a href={`sms:${c.phone}`} className="btn-secondary">Text</a>}
            {c.email && <a href={`mailto:${c.email}`} className="btn-secondary">Email</a>}
          </div>
        )}

        <dl className="divide-y divide-gray-100 rounded-xl border border-gray-200">
          <Row label="Phone" value={formatPhone(c.phone)} />
          <Row label="Email" value={c.email} />
          <div className="px-4 py-3">
            <dt className="text-sm text-gray-500">Address</dt>
            <dd className="mt-0.5 text-base text-gray-900">
              {mapsHref ? <a href={mapsHref} target="_blank" rel="noreferrer" className="text-accent underline">{c.address}</a> : "—"}
            </dd>
          </div>
          <Row label="Lead source" value={leadSourceLabel(c.lead_source)} />
          <Row label="Added" value={added} />
        </dl>

        <section>
          <h2 className="mb-2 text-lg font-bold text-gray-900">Jobs</h2>
          {jobs.length > 0 && (
            <ul className="mb-3 divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200">
              {jobs.map((j) => {
                const amount = j.final_price ?? j.quote_amount;
                return (
                  <li key={j.id}>
                    <Link href={`/jobs/${j.id}`} className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 active:bg-gray-50">
                      <div className="min-w-0">
                        <p className="truncate text-base text-gray-900">{j.service || "Job"}</p>
                        <p className="text-sm text-gray-500">{formatDay(j.scheduled_date ?? j.created_at)}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className={`rounded-full px-3 py-1 text-xs font-medium ${j.stage === "lost" ? "bg-red-50 text-red-700" : "bg-accent-soft text-accent"}`}>
                          {stageLabel(j.stage)}
                        </span>
                        {amount !== null && <p className="mt-1 text-sm text-gray-700">{formatMoney(amount)}</p>}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          <Link href={`/contacts/${id}/jobs/new`} className="btn-secondary w-full">+ New job</Link>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-bold text-gray-900">Vehicles</h2>
          {vehicles.length > 0 && (
            <ul className="mb-3 divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200">
              {vehicles.map((v) => (
                <li key={v.id}>
                  <Link
                    href={`/contacts/${id}/vehicles/${v.id}`}
                    className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 active:bg-gray-50"
                  >
                    <span className="text-base text-gray-900">{vehicleLabel(v)}</span>
                    <span className="text-sm font-medium text-accent">Edit</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href={`/contacts/${id}/vehicles/new`} className="btn-secondary w-full">+ Add vehicle</Link>
        </section>

        <section>
          <h2 className="mb-2 text-lg font-bold text-gray-900">Notes</h2>
          <p className="whitespace-pre-wrap rounded-xl border border-gray-200 px-4 py-3 text-base text-gray-800">{c.notes || "No notes yet."}</p>
        </section>

        <DeleteButton
          onDelete={deleteContact.bind(null, id)}
          label="Delete contact"
          confirmText={`Delete ${c.name}? This can't be undone.`}
        />
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="px-4 py-3">
      <dt className="text-sm text-gray-500">{label}</dt>
      <dd className="mt-0.5 text-base text-gray-900">{value || "—"}</dd>
    </div>
  );
}
