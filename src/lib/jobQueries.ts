import type { SupabaseClient } from "@supabase/supabase-js";
import type { Job } from "./jobs";
import type { Vehicle } from "./vehicles";

export type JobWithRefs = Job & {
  contact: { id: string; name: string; phone: string | null } | null;
  vehicle: Pick<Vehicle, "year" | "make" | "model"> | null;
};

const SELECT = "*, contact:contacts(id, name, phone), vehicle:vehicles(year, make, model)";

export async function loadJob(supabase: SupabaseClient, id: string) {
  const { data } = await supabase.from("jobs").select(SELECT).eq("id", id).maybeSingle();
  return data as JobWithRefs | null;
}

export const COMPLETED_DAYS_SHOWN = 30;

/**
 * "open" = everything on the board. The Completed column only shows the last
 * 30 days so it stays short; older jobs remain on each customer's profile.
 */
export async function loadJobs(supabase: SupabaseClient, which: "open" | "lost") {
  let q = supabase.from("jobs").select(SELECT);
  if (which === "lost") {
    q = q.eq("stage", "lost").order("lost_at", { ascending: false });
  } else {
    const cutoff = new Date(Date.now() - COMPLETED_DAYS_SHOWN * 24 * 60 * 60 * 1000).toISOString();
    q = q
      .neq("stage", "lost")
      .or(`stage.neq.completed,completed_at.gte.${cutoff}`)
      .order("stage_changed_at", { ascending: false });
  }
  const { data, error } = await q.limit(500);
  return { jobs: (data ?? []) as JobWithRefs[], error };
}
