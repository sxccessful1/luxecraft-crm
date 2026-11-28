import { describe, expect, it } from "vitest";
import { summarizeCustomer } from "@/lib/customer";
import type { Stage } from "@/lib/jobs";

const job = (stage: Stage, final_price: number | null = null, stage_changed_at = "2026-11-01T00:00:00Z") => ({
  stage,
  final_price,
  stage_changed_at,
});

describe("summarizeCustomer", () => {
  it("no jobs", () => {
    expect(summarizeCustomer([])).toEqual({ stage: null, stageText: null, totalSpent: 0, completedJobs: 0 });
  });

  it("open job wins over history", () => {
    const s = summarizeCustomer([job("completed", 300), job("quoted")]);
    expect(s).toMatchObject({ stage: "quoted", stageText: "Quoted", totalSpent: 300, completedJobs: 1 });
  });

  it("most recently moved open job wins", () => {
    const s = summarizeCustomer([job("contacted", null, "2026-11-01T00:00:00Z"), job("booked", null, "2026-11-20T00:00:00Z")]);
    expect(s.stage).toBe("booked");
  });

  it("past customer when only completed jobs", () => {
    const s = summarizeCustomer([job("completed", 250), job("completed", 400.5), job("lost")]);
    expect(s).toEqual({ stage: "completed", stageText: "Past customer", totalSpent: 650.5, completedJobs: 2 });
  });

  it("completed job without a price counts as a job but adds nothing", () => {
    expect(summarizeCustomer([job("completed", null)])).toMatchObject({ totalSpent: 0, completedJobs: 1 });
  });

  it("price from the database arrives as text", () => {
    expect(summarizeCustomer([{ ...job("completed"), final_price: "199.99" as unknown as number }]).totalSpent).toBeCloseTo(199.99);
  });

  it("lost when every job was lost", () => {
    expect(summarizeCustomer([job("lost"), job("lost")])).toMatchObject({ stage: "lost", stageText: "Lost", totalSpent: 0 });
  });

  it("price on a non-completed job doesn't count as spent", () => {
    expect(summarizeCustomer([job("booked", 500)]).totalSpent).toBe(0);
  });
});
