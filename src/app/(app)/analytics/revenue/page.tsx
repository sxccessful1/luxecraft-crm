import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { isPeriod, parseOffset, rangeLabel, type Period } from "@/lib/analytics";
import { loadRevenueJobs } from "@/lib/analyticsQuery";
import { leadSourceLabel } from "@/lib/contacts";
import { formatDay } from "@/lib/dates";
import { formatMoney } from "@/lib/jobs";
import { PageHeader } from "@/components/PageHeader";
import { PeriodNav } from "@/components/PeriodNav";

export default async function RevenuePage({ searchParams }: PageProps<"/analytics/revenue">) {
  const { supabase } = await requireUser();
  const sp = await searchParams;
  const period: Period = isPeriod(sp.period) ? sp.period : "week";
  const offset = parseOffset(sp.offset);
  const { range, jobs, total, error } = await loadRevenueJobs(supabase, period, offset);
  const backHref = `/analytics?period=${period}${offset !== 0 ? `&offset=${offset}` : ""}`;
  const missingPrice = jobs.filter((j) => j.final_price === null).length;

  return (
    <>
      <PageHeader title="Revenue" backHref={backHref} />
      <div className="space-y-5 px-4 pt-4">
        <PeriodNav basePath="/analytics/revenue" period={period} offset={offset} label={rangeLabel(period, range)} />

        {error ? (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-red-700">Couldn&apos;t load revenue. Pull down to refresh.</p>
        ) : (
          <>
            <div className="rounded-xl border border-gray-200 px-4 py-4 text-center">
              <p className="text-sm text-gray-500">Total</p>
              <p className="text-4xl font-bold tabular-nums text-gray-900">{formatMoney(total)}</p>
              <p className="mt-1 text-sm text-gray-500">
                {jobs.length} completed {jobs.length === 1 ? "job" : "jobs"}
              </p>
            </div>

            {missingPrice > 0 && (
              <p className="rounded-xl bg-amber-50 px-4 py-3 text-amber-800">
                {missingPrice} {missingPrice === 1 ? "job has" : "jobs have"} no price yet. Tap {missingPrice === 1 ? "it" : "one"} to add it.
              </p>
            )}

            {jobs.length === 0 ? (
              <p className="py-10 text-center text-gray-500">No completed jobs in this {period}.</p>
            ) : (
              <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200">
                {jobs.map((j) => (
                  <li key={j.id}>
                    <Link href={`/jobs/${j.id}`} className="flex min-h-16 items-center justify-between gap-3 px-4 py-3 active:bg-gray-50">
                      <div className="min-w-0">
                        <p className="truncate text-base font-semibold text-gray-900">{j.contact?.name ?? "Customer"}</p>
                        <p className="truncate text-sm text-gray-500">
                          {[j.service, formatDay(j.completed_at), j.contact ? leadSourceLabel(j.contact.lead_source) : null]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <p className={`shrink-0 text-base font-semibold tabular-nums ${j.final_price === null ? "text-amber-700" : "text-gray-900"}`}>
                        {j.final_price === null ? "No price" : formatMoney(j.final_price)}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </>
  );
}
