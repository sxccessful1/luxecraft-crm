import { easternToday, zonedTime } from "./dates";
import { formText } from "./form";

export const STAGES = [
  { value: "new_lead", label: "New Lead" },
  { value: "contacted", label: "Contacted" },
  { value: "quoted", label: "Quoted" },
  { value: "booked", label: "Booked" },
  { value: "completed", label: "Completed" },
] as const;

export type OpenStage = (typeof STAGES)[number]["value"];
export type Stage = OpenStage | "lost";

export function isStage(v: unknown): v is Stage {
  return v === "lost" || STAGES.some((s) => s.value === v);
}

export function stageLabel(stage: string): string {
  if (stage === "lost") return "Lost";
  return STAGES.find((s) => s.value === stage)?.label ?? stage;
}

export type Job = {
  id: string;
  contact_id: string;
  service: string | null;
  stage: Stage;
  stage_before_lost: OpenStage | null;
  quote_amount: number | null;
  final_price: number | null;
  scheduled_date: string | null;
  notes: string | null;
  stage_changed_at: string;
  booked_at: string | null;
  completed_at: string | null;
  lost_at: string | null;
  /** Added from a profile as an already-finished job (not a lead). */
  logged_as_completed: boolean;
  created_at: string;
};

export type StagePatch = Partial<
  Pick<Job, "stage" | "stage_before_lost" | "stage_changed_at" | "booked_at" | "completed_at" | "lost_at">
>;

const PRE_BOOKING: Stage[] = ["new_lead", "contacted", "quoted"];

/**
 * What to save when a card moves to a new stage. Keeps the dates the
 * analytics rely on (booked, completed, lost) in step with the stage.
 */
export function stageChangePatch(
  job: Pick<Job, "stage" | "booked_at">,
  next: Stage,
  now: Date = new Date(),
): StagePatch {
  if (job.stage === next) return {};
  const ts = now.toISOString();
  const patch: StagePatch = { stage: next, stage_changed_at: ts };

  if (next === "lost") {
    patch.stage_before_lost = job.stage === "lost" ? null : job.stage;
    patch.lost_at = ts;
    // A lost job keeps its booked date: it did get booked, then fell through.
    return patch;
  }

  // Leaving "lost" (reopened) clears the lost markers.
  if (job.stage === "lost") {
    patch.lost_at = null;
    patch.stage_before_lost = null;
  }

  if (next === "booked" || next === "completed") {
    if (!job.booked_at) patch.booked_at = ts;
  } else if (PRE_BOOKING.includes(next)) {
    patch.booked_at = null;
  }

  patch.completed_at = next === "completed" ? ts : null;
  return patch;
}

/** Where a lost job goes when reopened: the stage it was in before. */
export function reopenStage(job: Pick<Job, "stage_before_lost">): OpenStage {
  return job.stage_before_lost ?? "new_lead";
}

export type MoneyResult = { ok: true; value: number | null } | { ok: false };

/** "$1,500" / "1500" / "1500.5" -> 1500.5. Empty -> null. */
export function parseMoney(input: string | null): MoneyResult {
  if (input === null) return { ok: true, value: null };
  const cleaned = input.replace(/[$,\s]/g, "");
  if (!cleaned) return { ok: true, value: null };
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(cleaned)) return { ok: false };
  return { ok: true, value: Number(cleaned) };
}

export function formatMoney(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "";
  const n = typeof value === "string" ? Number(value) : value;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export type JobInput = Pick<Job, "service" | "quote_amount" | "final_price" | "scheduled_date" | "notes">;
export type JobParseResult = { ok: true; data: JobInput; vehicleIds: string[] } | { ok: false; error: string };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Read the job form. Only fields present on the form are checked.
 * `notesKey` lets the New lead form keep its single Notes box for the contact.
 */
export function parseJobForm(form: FormData, notesKey = "notes"): JobParseResult {
  const quote = parseMoney(formText(form, "quote_amount"));
  if (!quote.ok) return { ok: false, error: "Quote should be a dollar amount, like 250." };
  const price = parseMoney(formText(form, "final_price"));
  if (!price.ok) return { ok: false, error: "Final price should be a dollar amount, like 250." };

  // Checkboxes: one "vehicle_ids" entry per ticked vehicle.
  const vehicleIds = [...new Set(form.getAll("vehicle_ids").filter((v): v is string => typeof v === "string" && v !== ""))];
  if (vehicleIds.some((id) => !UUID_RE.test(id))) return { ok: false, error: "Pick vehicles from the list." };

  const date = formText(form, "scheduled_date");
  if (date && (!DATE_RE.test(date) || Number.isNaN(Date.parse(date)))) {
    return { ok: false, error: "That date doesn't look right." };
  }

  return {
    ok: true,
    data: {
      service: formText(form, "service"),
      quote_amount: quote.value,
      final_price: price.value,
      scheduled_date: date,
      notes: formText(form, notesKey),
    },
    vehicleIds,
  };
}

export type CompletedJobInsert = Pick<Job, "service" | "final_price" | "scheduled_date" | "notes"> & {
  stage: "completed";
  logged_as_completed: true;
  completed_at: string;
  booked_at: string;
  stage_changed_at: string;
};

export type CompletedJobParse =
  | { ok: true; data: CompletedJobInsert; vehicleIds: string[] }
  | { ok: false; error: string };

/**
 * The "log a completed job" form on a customer's profile: the job is saved as
 * Completed with its price, so it counts toward revenue straight away.
 * A job done today is stamped with the current time; an earlier day at noon Eastern.
 */
export function parseCompletedJobForm(form: FormData, now: Date = new Date()): CompletedJobParse {
  const base = parseJobForm(form);
  if (!base.ok) return base;

  if (base.data.final_price === null) return { ok: false, error: "Enter the price you were paid." };

  const today = easternToday(now);
  const date = base.data.scheduled_date ?? today;
  if (date > today) return { ok: false, error: "The date can't be in the future." };

  const [y, m, d] = date.split("-").map(Number);
  const doneAt = (date === today ? now : zonedTime(y, m, d, 12)).toISOString();

  return {
    ok: true,
    vehicleIds: base.vehicleIds,
    data: {
      service: base.data.service,
      final_price: base.data.final_price,
      scheduled_date: date,
      notes: base.data.notes,
      stage: "completed",
      logged_as_completed: true,
      completed_at: doneAt,
      booked_at: doneAt,
      stage_changed_at: doneAt,
    },
  };
}
