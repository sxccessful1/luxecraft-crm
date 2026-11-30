import { TIME_ZONE, zonedDate, zonedTime } from "./dates";
import { LEAD_SOURCES, type LeadSource } from "./contacts";

export type Period = "week" | "month";

export function isPeriod(v: unknown): v is Period {
  return v === "week" || v === "month";
}

const midnight = (year: number, month: number, day: number, timeZone: string) => zonedTime(year, month, day, 0, timeZone);

export type Range = { start: Date; end: Date };

/** How far back you can page (about 10 years of weeks). */
export const MAX_PERIODS_BACK = 520;

/** "?offset=-3" → -3. Only 0 (this period) or earlier periods; anything else is 0. */
export function parseOffset(v: unknown): number {
  const n = typeof v === "string" && /^-?\d+$/.test(v) ? Number(v) : 0;
  return n <= 0 && n >= -MAX_PERIODS_BACK ? n : 0;
}

/**
 * A week (Monday 12:00 am ET to next Monday) or a month (1st 12:00 am ET to
 * the 1st of next month). End is exclusive. `offset` 0 = this one, -1 = the
 * one before, and so on.
 */
export function periodRange(period: Period, now: Date = new Date(), timeZone = TIME_ZONE, offset = 0): Range {
  const t = zonedDate(now, timeZone);
  if (period === "month") {
    // Plain calendar arithmetic: Date.UTC rolls months/years over for us.
    const first = new Date(Date.UTC(t.year, t.month - 1 + offset, 1, 12));
    const next = new Date(Date.UTC(t.year, t.month + offset, 1, 12));
    return {
      start: midnight(first.getUTCFullYear(), first.getUTCMonth() + 1, 1, timeZone),
      end: midnight(next.getUTCFullYear(), next.getUTCMonth() + 1, 1, timeZone),
    };
  }
  const daysSinceMonday = (t.weekday + 6) % 7;
  // Do the day arithmetic on a plain calendar date (noon UTC avoids any edge).
  const monday = new Date(Date.UTC(t.year, t.month - 1, t.day - daysSinceMonday + 7 * offset, 12));
  const nextMonday = new Date(Date.UTC(monday.getUTCFullYear(), monday.getUTCMonth(), monday.getUTCDate() + 7, 12));
  return {
    start: midnight(monday.getUTCFullYear(), monday.getUTCMonth() + 1, monday.getUTCDate(), timeZone),
    end: midnight(nextMonday.getUTCFullYear(), nextMonday.getUTCMonth() + 1, nextMonday.getUTCDate(), timeZone),
  };
}

/** "Nov 23 – Nov 29" for a week, "November 2026" for a month. */
export function rangeLabel(period: Period, r: Range, timeZone = TIME_ZONE): string {
  if (period === "month") {
    return r.start.toLocaleDateString("en-US", { timeZone, month: "long", year: "numeric" });
  }
  const last = new Date(r.end.getTime() - 1);
  const fmt = (d: Date) => d.toLocaleDateString("en-US", { timeZone, month: "short", day: "numeric" });
  return `${fmt(r.start)} – ${fmt(last)}`;
}

export type AnalyticsJob = {
  stage: string;
  created_at: string;
  booked_at: string | null;
  completed_at: string | null;
  final_price: number | string | null;
  lead_source: LeadSource | null;
  /** Logged from a profile as already finished: counts for revenue, not as a new lead. */
  logged_as_completed?: boolean;
};

export type Metrics = {
  newLeads: number;
  /** Jobs booked during the period (even if later completed or lost). */
  booked: number;
  /** Of this period's new leads, the share that have been booked so far (0–1), or null with no leads. */
  bookingRate: number | null;
  /** Final prices of jobs completed during the period. */
  revenue: number;
  completedJobs: number;
  /** Completed in the period but no final price entered yet. */
  completedWithoutPrice: number;
  /** New leads in the period by where the customer came from, in fixed order. */
  sources: { source: LeadSource; label: string; count: number }[];
  /** Revenue in the period by where the paying customer came from, in fixed order. */
  revenueBySource: { source: LeadSource; label: string; amount: number; jobs: number }[];
};

function inRange(value: string | null, r: Range): boolean {
  if (!value) return false;
  const t = Date.parse(value);
  return t >= r.start.getTime() && t < r.end.getTime();
}

export function computeMetrics(jobs: AnalyticsJob[], r: Range): Metrics {
  const leads = jobs.filter((j) => !j.logged_as_completed && inRange(j.created_at, r));
  const bookedLeads = leads.filter((j) => j.booked_at !== null).length;
  const completed = jobs.filter((j) => j.stage === "completed" && inRange(j.completed_at, r));

  const counts = new Map<LeadSource, number>();
  for (const j of leads) {
    const s = j.lead_source ?? "other";
    counts.set(s, (counts.get(s) ?? 0) + 1);
  }

  const money = new Map<LeadSource, { amount: number; jobs: number }>();
  for (const j of completed) {
    const s = j.lead_source ?? "other";
    const cur = money.get(s) ?? { amount: 0, jobs: 0 };
    money.set(s, { amount: cur.amount + Number(j.final_price ?? 0), jobs: cur.jobs + 1 });
  }

  return {
    newLeads: leads.length,
    booked: jobs.filter((j) => inRange(j.booked_at, r)).length,
    bookingRate: leads.length > 0 ? bookedLeads / leads.length : null,
    revenue: completed.reduce((sum, j) => sum + Number(j.final_price ?? 0), 0),
    completedJobs: completed.length,
    completedWithoutPrice: completed.filter((j) => j.final_price === null).length,
    sources: LEAD_SOURCES.map((s) => ({ source: s.value, label: s.label, count: counts.get(s.value) ?? 0 })),
    revenueBySource: LEAD_SOURCES.map((s) => ({
      source: s.value,
      label: s.label,
      amount: money.get(s.value)?.amount ?? 0,
      jobs: money.get(s.value)?.jobs ?? 0,
    })),
  };
}

export function formatPercent(rate: number | null): string {
  return rate === null ? "—" : `${Math.round(rate * 100)}%`;
}
