import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { leadSourceLabel, type Contact } from "@/lib/contacts";
import { summarizeCustomer } from "@/lib/customer";
import { formatDay } from "@/lib/dates";
import { loadContactJobs } from "@/lib/jobQueries";
import { formatMoney, stageLabel, type Stage } from "@/lib/jobs";
import { formatPhone } from "@/lib/phone";
import { vehicleLabel, vehicleList, type Vehicle } from "@/lib/vehicles";
import { DeleteButton } from "@/components/DeleteButton";
import { PageHeader } from "@/components/PageHeader";
import { deleteContact } from "../actions";

export default async function ContactProfilePage({ params }: PageProps<"/contacts/[id]">) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const [{ data }, { data: vehicleRows }, jobs] = await Promise.all([
    supabase.from("contacts").select("*").eq("id", id).maybeSingle(),
    supabase.from("vehicles").select("*").eq("contact_id", id).order("created_at", { ascending: true }),
    loadContactJobs(supabase, id),
  ]);
  if (!data) notFound();
  const c = data as Contact;
  const vehicles = (vehicleRows ?? []) as Vehicle[];
  const summary = summarizeCustomer(jobs);

  const mapsHref = c.address ? `https://maps.google.com/?q=${encodeURIComponent(c.address)}` : null;

  return (
    <>
      <PageHeader
        title={c.name}
        backHref="/contacts"
        right={<Link href={`/contacts/${id}/edit`} className="min-h-12 px-2 py-3 font-semibold text-accent">Edit</Link>}
      />
      <div className="space-y-6 px-4 pt-4">
        {/* At a glance */}
        <div className="rounded-xl border border-gray-200 px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            {summary.stage ? (
              <StagePill stage={summary.stage} text={summary.stageText ?? ""} large />
            ) : (
              <span className="text-base text-gray-500">No jobs yet</span>
            )}
            <span className="text-sm text-gray-500">{leadSourceLabel(c.lead_source)}</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <p className="text-sm text-gray-500">Total spent</p>
              <p className="text-2xl font-bold text-gray-900">{formatMoney(summary.totalSpent)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Jobs done</p>
              <p className="text-2xl font-bold text-gray-900">{summary.completedJobs}</p>
            </div>
          </div>
        </div>

        {(c.phone || c.email) && (
          <div className="flex gap-2">
            {c.phone && <a href={`tel:${c.phone}`} className="btn-primary flex-1">Call</a>}
            {c.phone && <a href={`sms:${c.phone}`} className="btn-secondary flex-1">Text</a>}
            {c.email && <a href={`mailto:${c.email}`} className="btn-secondary flex-1">Email</a>}
          </div>
        )}

        {/* Job history */}
        <section>
          <h2 className="mb-2 text-lg font-bold text-gray-900">Job history</h2>
          {jobs.length > 0 && (
            <ul className="mb-3 space-y-2">
              {jobs.map((j) => {
                const price =
                  j.stage === "completed"
                    ? j.final_price !== null ? formatMoney(j.final_price) : "No final price"
                    : j.quote_amount !== null ? `Quote ${formatMoney(j.quote_amount)}` : null;
                const when = j.scheduled_date ?? j.completed_at ?? j.created_at;
                return (
                  <li key={j.id}>
                    <Link href={`/jobs/${j.id}`} className="block rounded-xl border border-gray-200 px-4 py-3 active:bg-gray-50">
                      <div className="flex items-start justify-between gap-3">
                        <p className="min-w-0 truncate text-base font-semibold text-gray-900">{j.service || "Job"}</p>
                        <StagePill stage={j.stage} text={stageLabel(j.stage)} />
                      </div>
                      <p className="mt-1 text-sm text-gray-600">
                        {[vehicleList(j.vehicles), formatDay(when)].filter(Boolean).join(" · ")}
                      </p>
                      {price && (
                        <p className={`mt-1 text-sm font-medium ${price === "No final price" ? "text-amber-700" : "text-gray-900"}`}>{price}</p>
                      )}
                      {j.notes && <p className="mt-1 truncate text-sm text-gray-500">{j.notes}</p>}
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

        <section>
          <h2 className="mb-2 text-lg font-bold text-gray-900">Details</h2>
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
            <Row label="Added" value={formatDay(c.created_at)} />
          </dl>
        </section>

        <DeleteButton
          onDelete={deleteContact.bind(null, id)}
          label="Delete contact"
          confirmText={`Delete ${c.name}? Their vehicles and jobs are deleted too. This can't be undone.`}
        />
      </div>
    </>
  );
}

function StagePill({ stage, text, large }: { stage: Stage; text: string; large?: boolean }) {
  const color =
    stage === "lost" ? "bg-red-50 text-red-700" : stage === "completed" ? "bg-green-50 text-green-700" : "bg-accent-soft text-accent";
  return (
    <span className={`shrink-0 rounded-full font-semibold ${color} ${large ? "px-4 py-1.5 text-base" : "px-3 py-1 text-xs"}`}>
      {text}
    </span>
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
