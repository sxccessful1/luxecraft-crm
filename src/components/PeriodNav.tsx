import Link from "next/link";
import { MAX_PERIODS_BACK, type Period } from "@/lib/analytics";

const PERIODS: { value: Period; label: string }[] = [
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

/** Week / Month switch plus ‹ earlier · later › arrows. Links only, so it works without JavaScript. */
export function PeriodNav({
  basePath,
  period,
  offset,
  label,
}: {
  basePath: string;
  period: Period;
  offset: number;
  label: string;
}) {
  const href = (p: Period, o: number) => `${basePath}?period=${p}${o !== 0 ? `&offset=${o}` : ""}`;
  const thisOne = period === "week" ? "This week" : "This month";
  const arrow = "flex min-h-12 min-w-12 items-center justify-center rounded-xl text-2xl font-semibold";

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1" role="tablist" aria-label="Time period">
        {PERIODS.map((p) => {
          const active = p.value === period;
          return (
            <Link
              key={p.value}
              href={href(p.value, 0)}
              role="tab"
              aria-selected={active}
              className={`flex min-h-12 items-center justify-center rounded-lg text-base font-semibold ${active ? "bg-white text-accent shadow-sm" : "text-gray-600"}`}
            >
              {p.label}
            </Link>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-2">
        {offset > -MAX_PERIODS_BACK ? (
          <Link href={href(period, offset - 1)} className={`${arrow} text-accent active:bg-gray-100`} aria-label={`Earlier ${period}`}>‹</Link>
        ) : (
          <span className={`${arrow} text-gray-300`} aria-hidden="true">‹</span>
        )}
        <div className="text-center">
          <p className="text-base font-semibold text-gray-900">{label}</p>
          {offset === 0 ? (
            <p className="text-xs text-gray-500">{thisOne}</p>
          ) : (
            <Link href={href(period, 0)} className="text-xs font-medium text-accent underline">Back to {thisOne.toLowerCase()}</Link>
          )}
        </div>
        {offset < 0 ? (
          <Link href={href(period, offset + 1)} className={`${arrow} text-accent active:bg-gray-100`} aria-label={`Later ${period}`}>›</Link>
        ) : (
          <span className={`${arrow} text-gray-300`} aria-hidden="true">›</span>
        )}
      </div>
    </div>
  );
}
