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

            <BarList
              id="revenue-sources"
              title="Where revenue came from"
              summary={
                m.revenue === 0
                  ? "No revenue in this period."
                  : `${formatMoney(m.revenue)} from ${m.completedJobs} completed ${m.completedJobs === 1 ? "job" : "jobs"}`
              }
              valueLabel="Revenue"
              total={m.revenue}
              rows={m.revenueBySource.map((s) => ({
                key: s.source,
                label: s.label,
                value: s.amount,
                display: formatMoney(s.amount),
                note: s.jobs > 0 ? `${s.jobs} ${s.jobs === 1 ? "job" : "jobs"}` : undefined,
              }))}
            />

            <BarList
              id="lead-sources"
              title="Where new leads came from"
              summary={m.newLeads === 0 ? "No new leads in this period." : `${m.newLeads} new ${m.newLeads === 1 ? "lead" : "leads"}`}
              valueLabel="Leads"
              total={m.newLeads}
              rows={m.sources.map((s) => ({ key: s.source, label: s.label, value: s.count, display: String(s.count) }))}
            />

            <details className="rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-600">
              <summary className="cursor-pointer py-1 font-medium text-gray-800">How these are counted</summary>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li><b>New leads:</b> new leads added in this period. Jobs you log as already done from a customer&apos;s profile don&apos;t count as leads.</li>
                <li><b>Booked:</b> jobs moved to Booked (or straight to Completed) in this period, even if later cancelled, plus jobs you logged as done.</li>
                <li><b>Booking rate:</b> of this period&apos;s new leads, how many have been booked so far.</li>
                <li><b>Revenue:</b> final prices of jobs moved to Completed in this period.</li>
                <li><b>Where revenue came from:</b> that revenue split by the lead source on each paying customer&apos;s contact.</li>
                <li>Weeks start Monday. All times are Eastern.</li>
              </ul>
            </details>
          </>
        )}
      </div>
    </>
  );
}

type BarRow = { key: string; label: string; value: number; display: string; note?: string };

/** One-color bar list: label, bar (longest = full width), value and share of the total. */
function BarList({
  id,
  title,
  summary,
  valueLabel,
  total,
  rows,
}: {
  id: string;
  title: string;
  summary: string;
  valueLabel: string;
  total: number;
  rows: BarRow[];
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`} className="mb-1 text-lg font-bold text-gray-900">{title}</h2>
      <p className="mb-3 text-sm text-gray-500">{summary}</p>
      <table className="w-full border-separate border-spacing-y-3">
        <thead className="sr-only">
          <tr><th>Source</th><th>Share</th><th>{valueLabel}</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <th scope="row" className="w-24 pr-3 text-left align-top text-base font-medium text-gray-900">
                {r.label}
                {r.note && <span className="block text-xs font-normal text-gray-500">{r.note}</span>}
              </th>
              <td className="w-full align-top">
                <div className="mt-1.5 h-3 w-full rounded-full bg-gray-100" aria-hidden="true">
                  {r.value > 0 && (
                    <div className="h-3 rounded-full bg-accent" style={{ width: `${Math.max(4, (r.value / max) * 100)}%` }} />
                  )}
                </div>
              </td>
              <td className="whitespace-nowrap pl-3 text-right align-top text-base tabular-nums text-gray-900">
                {r.display}
                <span className="ml-1 text-sm text-gray-500">{total > 0 ? `(${formatPercent(r.value / total)})` : ""}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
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
