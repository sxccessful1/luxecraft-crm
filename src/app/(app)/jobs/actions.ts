"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseContactForm } from "@/lib/contacts";
import {
  isStage,
  parseCompletedJobForm,
  parseJobForm,
  reopenStage,
  stageChangePatch,
  type Job,
  type Stage,
} from "@/lib/jobs";
import { requireUser } from "@/lib/supabase/server";

export type FormState = { error: string | null };

const SAVE_ERROR = "Couldn't save. Check your connection and try again.";

function refresh(contactId?: string, jobId?: string) {
  revalidatePath("/pipeline");
  revalidatePath("/pipeline/lost");
  if (contactId) revalidatePath(`/contacts/${contactId}`);
  if (jobId) revalidatePath(`/jobs/${jobId}`);
}

/** New lead from the pipeline: creates the contact and its first job together. */
export async function createLead(_prev: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const contact = parseContactForm(form);
  if (!contact.ok) return { error: contact.error };
  // The lead form's Notes box belongs to the contact, so the job gets no notes here.
  const job = parseJobForm(form, "job_notes");
  if (!job.ok) return { error: job.error };

  const { data: c, error: cErr } = await supabase.from("contacts").insert(contact.data).select("id").single();
  if (cErr || !c) return { error: SAVE_ERROR };

  const { error: jErr } = await supabase.from("jobs").insert({ ...job.data, contact_id: c.id });
  if (jErr) {
    // Don't leave a half-saved lead behind.
    await supabase.from("contacts").delete().eq("id", c.id);
    return { error: SAVE_ERROR };
  }

  revalidatePath("/contacts");
  refresh(c.id);
  redirect("/pipeline");
}

/** A finished job for a customer you already have: saved as Completed with its price. */
export async function logCompletedJob(contactId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const job = parseCompletedJobForm(form);
  if (!job.ok) return { error: job.error };
  return insertJob(contactId, job.data, job.vehicleIds);
}

/** A not-yet-done job for a customer you already have: goes on the pipeline as a New Lead. */
export async function createJob(contactId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const job = parseJobForm(form);
  if (!job.ok) return { error: job.error };
  return insertJob(contactId, job.data, job.vehicleIds);
}

async function insertJob(contactId: string, fields: Record<string, unknown>, vehicleIds: string[]): Promise<FormState> {
  const { supabase } = await requireUser();
  const job = { data: fields, vehicleIds };

  const { data, error } = await supabase
    .from("jobs")
    .insert({ ...job.data, contact_id: contactId })
    .select("id")
    .single();
  if (error || !data) return { error: SAVE_ERROR };

  if (job.vehicleIds.length > 0) {
    const { error: vErr } = await supabase.rpc("set_job_vehicles", { p_job_id: data.id, p_vehicle_ids: job.vehicleIds });
    if (vErr) {
      // Don't leave a job behind without the vehicles that were picked.
      await supabase.from("jobs").delete().eq("id", data.id);
      return { error: SAVE_ERROR };
    }
  }

  refresh(contactId, data.id);
  redirect(`/contacts/${contactId}`);
}

export async function updateJob(jobId: string, contactId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const job = parseJobForm(form);
  if (!job.ok) return { error: job.error };

  const { error } = await supabase.from("jobs").update(job.data).eq("id", jobId);
  if (error) return { error: SAVE_ERROR };

  const { error: vErr } = await supabase.rpc("set_job_vehicles", { p_job_id: jobId, p_vehicle_ids: job.vehicleIds });
  if (vErr) return { error: "Saved the job, but couldn't update its vehicles. Try again." };

  refresh(contactId, jobId);
  redirect(`/jobs/${jobId}`);
}

async function applyStage(jobId: string, next: Stage): Promise<{ ok: boolean; contactId?: string }> {
  if (!isStage(next)) return { ok: false };
  const { supabase } = await requireUser();
  const { data } = await supabase
    .from("jobs")
    .select("stage, booked_at, contact_id")
    .eq("id", jobId)
    .maybeSingle();
  if (!data) return { ok: false };

  const patch = stageChangePatch(data as Pick<Job, "stage" | "booked_at">, next);
  if (Object.keys(patch).length > 0) {
    const { error } = await supabase.from("jobs").update(patch).eq("id", jobId);
    if (error) return { ok: false };
  }
  refresh(data.contact_id, jobId);
  return { ok: true, contactId: data.contact_id };
}

/** Used by the drag-and-drop board and the "Move to" menu. */
export async function moveJob(jobId: string, next: Stage): Promise<{ ok: boolean }> {
  const { ok } = await applyStage(jobId, next);
  return { ok };
}

/** Used by the stage buttons on the job page. */
export async function setStage(jobId: string, next: Stage): Promise<void> {
  await applyStage(jobId, next);
}

export async function reopenJob(jobId: string): Promise<void> {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("jobs").select("stage_before_lost").eq("id", jobId).maybeSingle();
  if (!data) return;
  await applyStage(jobId, reopenStage(data as Pick<Job, "stage_before_lost">));
}

export async function deleteJob(jobId: string, contactId: string): Promise<void> {
  const { supabase } = await requireUser();
  await supabase.from("jobs").delete().eq("id", jobId);
  refresh(contactId);
  redirect("/pipeline");
}
