import type { Job, Stage } from "./jobs";

export type CustomerSummary = {
  /** The stage to show at the top of the profile, or null if they have no jobs. */
  stage: Stage | null;
  /** Short wording for that stage, e.g. "Booked" or "Past customer". */
  stageText: string | null;
  /** Total of final prices on completed jobs. */
  totalSpent: number;
  completedJobs: number;
};

const OPEN_LABELS: Record<string, string> = {
  new_lead: "New Lead",
  contacted: "Contacted",
  quoted: "Quoted",
  booked: "Booked",
};

type JobLike = Pick<Job, "stage" | "final_price" | "stage_changed_at">;

/**
 * The profile's headline: an open job (most recently moved) wins; otherwise
 * they're a past customer if any job was completed; otherwise lost.
 */
export function summarizeCustomer(jobs: JobLike[]): CustomerSummary {
  const completed = jobs.filter((j) => j.stage === "completed");
  const totalSpent = completed.reduce((sum, j) => sum + Number(j.final_price ?? 0), 0);

  const open = jobs
    .filter((j) => j.stage in OPEN_LABELS)
    .sort((a, b) => Date.parse(b.stage_changed_at) - Date.parse(a.stage_changed_at));

  let stage: Stage | null = null;
  let stageText: string | null = null;
  if (open.length > 0) {
    stage = open[0].stage;
    stageText = OPEN_LABELS[stage];
  } else if (completed.length > 0) {
    stage = "completed";
    stageText = "Past customer";
  } else if (jobs.length > 0) {
    stage = "lost";
    stageText = "Lost";
  }

  return { stage, stageText, totalSpent, completedJobs: completed.length };
}
