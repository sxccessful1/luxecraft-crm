import { TIME_ZONE } from "./dates";
import { LEAD_SOURCES, type LeadSource } from "./contacts";

export type Period = "week" | "month";

export function isPeriod(v: unknown): v is Period {
  return v === "week" || v === "month";
}

/** Minutes Eastern Time is ahead of UTC at this instant (negative: -300 in winter, -240 in summer). */
function zoneOffsetMinutes(at: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - at.getTime()) / 60000);
}

/** The calendar date (year, month 1-12, day, weekday 0=Sun) in Eastern Time. */
function zonedDate(at: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
  }).formatToParts(at);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { year: Number(get("year")), month: Number(get("month")), day: Number(get("day")), weekday };
}

/** The UTC instant of midnight Eastern Time on a calendar date (handles daylight saving). */
function midnight(year: number, month: number, day: number, timeZone: string): Date {
  const guess = new Date(Date.UTC(year, month - 1, day));
  const first = new Date(guess.getTime() - zoneOffsetMinutes(guess, timeZone) * 60000);
  // Re-check at the resulting instant in case the offset differs there.
  return new Date(guess.getTime() - zoneOffsetMinutes(first, timeZone) * 60000);
}

export type Range = { start: Date; end: Date };

/**
 * This week (Monday 12:00 am ET to next Monday) or this month (1st 12:00 am
 * ET to the 1st of next month). End is exclusive.
 */
export function periodRange(period: Period, now: Date = new Date(), timeZone = TIME_ZONE): Range {
  const t = zonedDate(now, timeZone);
  if (period === "month") {
    const nextYear = t.month === 12 ? t.year + 1 : t.year;
    const nextMonth = t.month === 12 ? 1 : t.month + 1;
    return { start: midnight(t.year, t.month, 1, timeZone), end: midnight(nextYear, nextMonth, 1, timeZone) };
  }
  const daysSinceMonday = (t.weekday + 6) % 7;
  // Do the day arithmetic on a plain calendar date (noon UTC avoids any edge).
  const monday = new Date(Date.UTC(t.year, t.month - 1, t.day - daysSinceMonday, 12));
  const nextMonday = new Date(monday.getTime() + 7 * 24 * 60 * 60 * 1000);
  return {
    start: midnight(monday.getUTCFullYear(), monday.getUTCMonth() + 1, monday.getUTCDate(), timeZone),
    end: midnight(nextMonday.getUTCFullYear(), nextMonday.getUTCMonth() + 1, nextMonday.getUTCDate(), timeZone),
  };
}

export type AnalyticsJob = {
  stage: string;
  created_at: string;
  booked_at: string | null;
  completed_at: string | null;
  final_price: number | string | null;
  lead_source: LeadSource | null;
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
};

function inRange(value: string | null, r: Range): boolean {
  if (!value) return false;
  const t = Date.parse(value);
  return t >= r.start.getTime() && t < r.end.getTime();
}

export function computeMetrics(jobs: AnalyticsJob[], r: Range): Metrics {
  const leads = jobs.filter((j) => inRange(j.created_at, r));
  const bookedLeads = leads.filter((j) => j.booked_at !== null).length;
  const completed = jobs.filter((j) => j.stage === "completed" && inRange(j.completed_at, r));

  const counts = new Map<LeadSource, number>();
  for (const j of leads) {
    const s = j.lead_source ?? "other";
    counts.set(s, (counts.get(s) ?? 0) + 1);
  }

  return {
    newLeads: leads.length,
    booked: jobs.filter((j) => inRange(j.booked_at, r)).length,
    bookingRate: leads.length > 0 ? bookedLeads / leads.length : null,
    revenue: completed.reduce((sum, j) => sum + Number(j.final_price ?? 0), 0),
    completedJobs: completed.length,
    completedWithoutPrice: completed.filter((j) => j.final_price === null).length,
    sources: LEAD_SOURCES.map((s) => ({ source: s.value, label: s.label, count: counts.get(s.value) ?? 0 })),
  };
}

export function formatPercent(rate: number | null): string {
  return rate === null ? "—" : `${Math.round(rate * 100)}%`;
}
