import Link from "next/link";
import { requireUser } from "@/lib/supabase/server";
import { formatPercent, isPeriod, type Period } from "@/lib/analytics";
import { loadAnalytics } from "@/lib/analyticsQuery";
import { TIME_ZONE } from "@/lib/dates";
import { formatMoney } from "@/lib/jobs";
import { PageHeader } from "@/components/PageHeader";

const PERIODS: { value: Period; label: string }[] = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
];

function rangeLabel(start: Date, end: Date) {
  const last = new Date(end.getTime() - 1);
  const fmt = (d: Date) => d.toLocaleDateString("en-US", { timeZone: TIME_ZONE, month: "short", day: "numeric" });
  return `${fmt(start)} – ${fmt(last)}`;
}

export default async function AnalyticsPage({ searchParams }: PageProps<"/analytics">) {
  const { supabase } = await requireUser();
  const sp = await searchParams;
  const period: Period = isPeriod(sp.period) ? sp.period : "week";
  const { range, metrics: m, error } = await loadAnalytics(supabase, period);
  const maxSource = Math.max(1, ...m.sources.map((s) => s.count));
  const bookedOfLeads = m.bookingRate === null ? 0 : Math.round(m.bookingRate * m.newLeads);

  return (
    <>
      <PageHeader title="Analytics" />
      <div className="space-y-6 px-4 pt-4">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1" role="tablist" aria-label="Time period">
          {PERIODS.map((p) => {
            const active = p.value === period;
            return (
              <Link
                key={p.value}
                href={`/analytics?period=${p.value}`}
                role="tab"
                aria-selected={active}
                className={`flex min-h-12 items-center justify-center rounded-lg text-base font-semibold ${active ? "bg-white text-accent shadow-sm" : "text-gray-600"}`}
              >
                {p.label}
              </Link>
            );
          })}
        </div>
        <p className="-mt-3 text-center text-sm text-gray-500">{rangeLabel(range.start, range.end)}</p>

        {error ? (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-red-700">Couldn&apos;t load the numbers. Pull down to refresh.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Tile label="New leads" value={String(m.newLeads)} />
              <Tile label="Booked" value={String(m.booked)} />
              <Tile
                label="Booking rate"
                value={formatPercent(m.bookingRate)}
                note={m.newLeads > 0 ? `${bookedOfLeads} of ${m.newLeads} new leads booked` : "No new leads yet"}
              />
              <Tile
                label="Revenue"
                value={formatMoney(m.revenue)}
                note={`${m.completedJobs} ${m.completedJobs === 1 ? "job" : "jobs"} completed`}
              />
            </div>

            {m.completedWithoutPrice > 0 && (
              <p className="rounded-xl bg-amber-50 px-4 py-3 text-amber-800">
                {m.completedWithoutPrice} completed {m.completedWithoutPrice === 1 ? "job has" : "jobs have"} no final price, so{" "}
                {m.completedWithoutPrice === 1 ? "it isn't" : "they aren't"} in revenue yet.
              </p>
            )}

            <section aria-labelledby="sources-heading">
              <h2 id="sources-heading" className="mb-1 text-lg font-bold text-gray-900">Where new leads came from</h2>
              <p className="mb-3 text-sm text-gray-500">
                {m.newLeads === 0 ? "No new leads in this period." : `${m.newLeads} new ${m.newLeads === 1 ? "lead" : "leads"}`}
              </p>
              <table className="w-full border-separate border-spacing-y-3">
                <thead className="sr-only">
                  <tr><th>Source</th><th>Share</th><th>Leads</th></tr>
                </thead>
                <tbody>
                  {m.sources.map((s) => {
                    const share = m.newLeads > 0 ? s.count / m.newLeads : 0;
                    return (
                      <tr key={s.source}>
                        <th scope="row" className="w-24 pr-3 text-left text-base font-medium text-gray-900">{s.label}</th>
                        <td className="w-full">
                          <div className="h-3 w-full rounded-full bg-gray-100" aria-hidden="true">
                            {s.count > 0 && (
                              <div className="h-3 rounded-full bg-accent" style={{ width: `${Math.max(4, (s.count / maxSource) * 100)}%` }} />
                            )}
                          </div>
                        </td>
                        <td className="whitespace-nowrap pl-3 text-right text-base tabular-nums text-gray-900">
                          {s.count}
                          <span className="ml-1 text-sm text-gray-500">{m.newLeads > 0 ? `(${formatPercent(share)})` : ""}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>

            <details className="rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-600">
              <summary className="cursor-pointer py-1 font-medium text-gray-800">How these are counted</summary>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li><b>New leads:</b> new leads added in this period. Jobs you log as already done from a customer&apos;s profile don&apos;t count as leads.</li>
                <li><b>Booked:</b> jobs moved to Booked (or straight to Completed) in this period, even if later cancelled, plus jobs you logged as done.</li>
                <li><b>Booking rate:</b> of this period&apos;s new leads, how many have been booked so far.</li>
                <li><b>Revenue:</b> final prices of jobs moved to Completed in this period.</li>
                <li>Weeks start Monday. All times are Eastern.</li>
              </ul>
            </details>
          </>
        )}
      </div>
    </>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-xl border border-gray-200 px-4 py-3">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums text-gray-900">{value}</p>
      {note && <p className="mt-1 text-xs text-gray-500">{note}</p>}
    </div>
  );
}
