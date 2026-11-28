import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { formatMoney, stageLabel } from "@/lib/jobs";
import { loadJobs } from "@/lib/jobQueries";
import { formatDay } from "@/lib/dates";
import { PageHeader } from "@/components/PageHeader";
import { reopenJob } from "../../jobs/actions";

export default async function LostPage() {
  const { supabase } = await requireUser();
  const { jobs, error } = await loadJobs(supabase, "lost");

  return (
    <>
      <PageHeader title="Lost leads" backHref="/pipeline" />
      <div className="space-y-3 px-4 pt-4">
        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-red-700">Couldn&apos;t load lost leads. Pull down to refresh.</p>}
        {!error && jobs.length === 0 && <p className="py-12 text-center text-gray-500">No lost leads.</p>}
        <ul className="space-y-3">
          {jobs.map((j) => (
            <li key={j.id} className="rounded-xl border border-gray-200">
              <Link href={`/jobs/${j.id}`} className="block px-4 py-3 active:bg-gray-50">
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate text-base font-semibold text-gray-900">{j.contact?.name ?? "Customer"}</p>
                  {j.quote_amount !== null && <p className="shrink-0 text-base text-gray-700">{formatMoney(j.quote_amount)}</p>}
                </div>
                <p className="text-sm text-gray-500">
                  {[j.service, j.lost_at ? `Lost ${formatDay(j.lost_at)}` : null, j.stage_before_lost ? `was ${stageLabel(j.stage_before_lost)}` : null]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </Link>
              <form action={reopenJob.bind(null, j.id)} className="border-t border-gray-100 p-2">
                <button type="submit" className="btn-secondary w-full">Reopen</button>
              </form>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
