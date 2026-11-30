import type { SupabaseClient } from "@supabase/supabase-js";
import { computeMetrics, periodRange, type AnalyticsJob, type Period } from "./analytics";
import type { LeadSource } from "./contacts";

type Row = Omit<AnalyticsJob, "lead_source"> & { contact: { lead_source: AnalyticsJob["lead_source"] } | null };

/** Loads only jobs that touched the period (created, booked or completed in it) and computes the numbers. */
export async function loadAnalytics(supabase: SupabaseClient, period: Period, offset = 0) {
  const range = periodRange(period, new Date(), undefined, offset);
  const start = range.start.toISOString();
  const end = range.end.toISOString();
  const { data, error } = await supabase
    .from("jobs")
    .select("stage, created_at, booked_at, completed_at, final_price, logged_as_completed, contact:contacts(lead_source)")
    .or(
      `and(created_at.gte.${start},created_at.lt.${end}),and(booked_at.gte.${start},booked_at.lt.${end}),and(completed_at.gte.${start},completed_at.lt.${end})`,
    )
    .limit(5000);

  const jobs: AnalyticsJob[] = ((data ?? []) as unknown as Row[]).map(({ contact, ...j }) => ({
    ...j,
    lead_source: contact?.lead_source ?? null,
  }));
  return { range, metrics: computeMetrics(jobs, range), error };
}

export type RevenueJob = {
  id: string;
  service: string | null;
  final_price: number | null;
  completed_at: string;
  contact: { id: string; name: string; lead_source: LeadSource } | null;
};

/** The completed jobs that make up a period's revenue, newest first. */
export async function loadRevenueJobs(supabase: SupabaseClient, period: Period, offset = 0) {
  const range = periodRange(period, new Date(), undefined, offset);
  const { data, error } = await supabase
    .from("jobs")
    .select("id, service, final_price, completed_at, contact:contacts(id, name, lead_source)")
    .eq("stage", "completed")
    .gte("completed_at", range.start.toISOString())
    .lt("completed_at", range.end.toISOString())
    .order("completed_at", { ascending: false })
    .limit(1000);

  const jobs = (data ?? []) as unknown as RevenueJob[];
  const total = jobs.reduce((sum, j) => sum + Number(j.final_price ?? 0), 0);
  return { range, jobs, total, error };
}
