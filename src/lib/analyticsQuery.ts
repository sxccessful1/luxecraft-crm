import type { SupabaseClient } from "@supabase/supabase-js";
import { computeMetrics, periodRange, type AnalyticsJob, type Period } from "./analytics";

type Row = Omit<AnalyticsJob, "lead_source"> & { contact: { lead_source: AnalyticsJob["lead_source"] } | null };

/** Loads only jobs that touched the period (created, booked or completed in it) and computes the numbers. */
export async function loadAnalytics(supabase: SupabaseClient, period: Period) {
  const range = periodRange(period);
  const start = range.start.toISOString();
  const { data, error } = await supabase
    .from("jobs")
    .select("stage, created_at, booked_at, completed_at, final_price, logged_as_completed, contact:contacts(lead_source)")
    .or(`created_at.gte.${start},booked_at.gte.${start},completed_at.gte.${start}`)
    .limit(5000);

  const jobs: AnalyticsJob[] = ((data ?? []) as unknown as Row[]).map(({ contact, ...j }) => ({
    ...j,
    lead_source: contact?.lead_source ?? null,
  }));
  return { range, metrics: computeMetrics(jobs, range), error };
}
