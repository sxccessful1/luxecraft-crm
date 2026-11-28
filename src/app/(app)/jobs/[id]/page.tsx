import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { formatMoney, STAGES, stageLabel } from "@/lib/jobs";
import { loadJob } from "@/lib/jobQueries";
import { formatPhone } from "@/lib/phone";
import { vehicleList } from "@/lib/vehicles";
import { formatDay } from "@/lib/dates";
import { DeleteButton } from "@/components/DeleteButton";
import { PageHeader } from "@/components/PageHeader";
import { deleteJob, reopenJob, setStage } from "../actions";

export default async function JobPage({ params }: PageProps<"/jobs/[id]">) {
  const { id } = await params;
  const { supabase } = await requireUser();
  const job = await loadJob(supabase, id);
  if (!job) notFound();

  const name = job.contact?.name ?? "Customer";
  const lost = job.stage === "lost";

  return (
    <>
      <PageHeader
        title={job.service || "Job"}
        backHref="/pipeline"
        right={<Link href={`/jobs/${id}/edit`} className="min-h-12 px-2 py-3 font-semibold text-accent">Edit</Link>}
      />
      <div className="space-y-6 px-4 pt-4">
        <Link href={`/contacts/${job.contact_id}`} className="flex min-h-16 items-center justify-between rounded-xl border border-gray-200 px-4 py-3 active:bg-gray-50">
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-gray-900">{name}</p>
            <p className="truncate text-sm text-gray-500">{formatPhone(job.contact?.phone) || "View profile"}</p>
          </div>
          <span className="text-2xl text-gray-400">›</span>
        </Link>

        <section>
          <h2 className="mb-2 text-lg font-bold text-gray-900">Stage</h2>
          {lost ? (
            <div className="space-y-3">
              <p className="rounded-xl bg-red-50 px-4 py-3 text-red-700">
                Marked lost{job.lost_at ? ` on ${formatDay(job.lost_at)}` : ""}.
              </p>
              <form action={reopenJob.bind(null, id)}>
                <button type="submit" className="btn-primary w-full">Reopen lead</button>
              </form>
            </div>
          ) : (
            <div className="space-y-2">
              {STAGES.map((s) => {
                const current = job.stage === s.value;
                return (
                  <form key={s.value} action={setStage.bind(null, id, s.value)}>
                    <button
                      type="submit"
                      disabled={current}
                      aria-current={current ? "step" : undefined}
                      className={`btn w-full justify-between ${current ? "bg-accent text-white disabled:opacity-100" : "border border-gray-300 bg-white text-gray-900"}`}
                    >
                      <span>{s.label}</span>
                      {current && <span className="text-sm font-medium">Current</span>}
                    </button>
                  </form>
                );
              })}
              <form action={setStage.bind(null, id, "lost")}>
                <button type="submit" className="btn-danger mt-2 w-full">Mark as lost</button>
              </form>
            </div>
          )}
        </section>

        <dl className="divide-y divide-gray-100 rounded-xl border border-gray-200">
          <Row label={job.vehicles.length > 1 ? "Vehicles" : "Vehicle"} value={vehicleList(job.vehicles)} />
          <Row label="Quote" value={formatMoney(job.quote_amount)} />
          <Row label="Final price" value={formatMoney(job.final_price)} />
          <Row label="Appointment" value={job.scheduled_date ? formatDay(job.scheduled_date) : null} />
          <Row label="Added" value={formatDay(job.created_at)} />
          <Row label="Stage" value={stageLabel(job.stage)} />
        </dl>

        {job.stage === "completed" && job.final_price === null && (
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-amber-800">
            Add the final price (tap Edit) so this job counts toward revenue.
          </p>
        )}

        <section>
          <h2 className="mb-2 text-lg font-bold text-gray-900">Job notes</h2>
          <p className="whitespace-pre-wrap rounded-xl border border-gray-200 px-4 py-3 text-base text-gray-800">{job.notes || "No notes yet."}</p>
        </section>

        <DeleteButton
          onDelete={deleteJob.bind(null, id, job.contact_id)}
          label="Delete job"
          confirmText="Delete this job? The contact stays. This can't be undone."
        />
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <dt className="text-sm text-gray-500">{label}</dt>
      <dd className="text-right text-base text-gray-900">{value || "—"}</dd>
    </div>
  );
}
