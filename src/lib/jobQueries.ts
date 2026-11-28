import type { SupabaseClient } from "@supabase/supabase-js";
import type { Job } from "./jobs";
import type { Vehicle } from "./vehicles";

export type JobVehicle = Pick<Vehicle, "id" | "year" | "make" | "model">;

export type JobWithRefs = Job & {
  contact: { id: string; name: string; phone: string | null } | null;
  vehicles: JobVehicle[];
};

const SELECT =
  "*, contact:contacts(id, name, phone), job_vehicles(vehicle:vehicles(id, year, make, model, created_at))";

type Row = Job & {
  contact: JobWithRefs["contact"];
  job_vehicles: { vehicle: (JobVehicle & { created_at: string }) | null }[] | null;
};

/** Flatten the link rows into a simple list of vehicles, oldest first. */
function shape(row: Row): JobWithRefs {
  const { job_vehicles, ...job } = row;
  const vehicles = (job_vehicles ?? [])
    .map((jv) => jv.vehicle)
    .filter((v): v is JobVehicle & { created_at: string } => v !== null)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map(({ id, year, make, model }) => ({ id, year, make, model }));
  return { ...job, vehicles };
}

export async function loadJob(supabase: SupabaseClient, id: string) {
  const { data } = await supabase.from("jobs").select(SELECT).eq("id", id).maybeSingle();
  return data ? shape(data as Row) : null;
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
  return { jobs: ((data ?? []) as Row[]).map(shape), error };
}

/** All of one customer's jobs, newest first, with their vehicles. */
export async function loadContactJobs(supabase: SupabaseClient, contactId: string) {
  const { data } = await supabase.from("jobs").select(SELECT).eq("contact_id", contactId).order("created_at", { ascending: false });
  return ((data ?? []) as Row[]).map(shape);
}
