import { describe, expect, it } from "vitest";
import { computeMetrics, formatPercent, parseOffset, periodRange, rangeLabel, type AnalyticsJob } from "@/lib/analytics";

describe("periodRange (Eastern Time)", () => {
  it("week starts Monday midnight ET in winter (UTC-5)", () => {
    // Saturday Nov 28, 2026, 3pm ET
    const r = periodRange("week", new Date("2026-11-28T20:00:00Z"));
    expect(r.start.toISOString()).toBe("2026-11-23T05:00:00.000Z");
    expect(r.end.toISOString()).toBe("2026-11-30T05:00:00.000Z");
  });

  it("Sunday night still belongs to the week that started Monday", () => {
    // Sunday Nov 29, 2026, 11pm ET = Monday 04:00 UTC
    const r = periodRange("week", new Date("2026-11-30T04:00:00Z"));
    expect(r.start.toISOString()).toBe("2026-11-23T05:00:00.000Z");
  });

  it("Monday just after midnight starts a new week", () => {
    const r = periodRange("week", new Date("2026-11-30T05:30:00Z"));
    expect(r.start.toISOString()).toBe("2026-11-30T05:00:00.000Z");
  });

  it("week in summer uses UTC-4", () => {
    const r = periodRange("week", new Date("2026-07-15T16:00:00Z")); // Wed Jul 15
    expect(r.start.toISOString()).toBe("2026-07-13T04:00:00.000Z");
  });

  it("week that crosses the clocks going back", () => {
    // Wed Nov 4, 2026; DST ended Sun Nov 1. Monday Nov 2 is already UTC-5.
    const r = periodRange("week", new Date("2026-11-04T17:00:00Z"));
    expect(r.start.toISOString()).toBe("2026-11-02T05:00:00.000Z");
    // Week of Oct 26 started in daylight time.
    const prev = periodRange("week", new Date("2026-10-28T17:00:00Z"));
    expect(prev.start.toISOString()).toBe("2026-10-26T04:00:00.000Z");
    expect(prev.end.toISOString()).toBe("2026-11-02T05:00:00.000Z");
  });

  it("month", () => {
    const r = periodRange("month", new Date("2026-11-28T20:00:00Z"));
    expect(r.start.toISOString()).toBe("2026-11-01T04:00:00.000Z"); // Nov 1 midnight was still daylight time
    expect(r.end.toISOString()).toBe("2026-12-01T05:00:00.000Z");
  });

  it("December rolls into next year", () => {
    const r = periodRange("month", new Date("2026-12-15T12:00:00Z"));
    expect(r.end.toISOString()).toBe("2027-01-01T05:00:00.000Z");
  });

  it("late evening on the last day of the month ET is still that month", () => {
    // Nov 30, 2026, 10pm ET = Dec 1 03:00 UTC
    const r = periodRange("month", new Date("2026-12-01T03:00:00Z"));
    expect(r.start.toISOString()).toBe("2026-11-01T04:00:00.000Z");
  });
});

describe("computeMetrics", () => {
  const range = { start: new Date("2026-11-23T05:00:00Z"), end: new Date("2026-11-30T05:00:00Z") };
  const IN = "2026-11-25T15:00:00Z";
  const BEFORE = "2026-11-10T15:00:00Z";
  const AFTER = "2026-12-02T15:00:00Z";

  const job = (o: Partial<AnalyticsJob>): AnalyticsJob => ({
    stage: "new_lead",
    created_at: IN,
    booked_at: null,
    completed_at: null,
    final_price: null,
    lead_source: "meta",
    ...o,
  });

  it("empty period", () => {
    const m = computeMetrics([], range);
    expect(m).toMatchObject({ newLeads: 0, booked: 0, bookingRate: null, revenue: 0, completedJobs: 0 });
    expect(m.sources.map((s) => s.count)).toEqual([0, 0, 0, 0]);
  });

  it("counts the period's numbers", () => {
    const m = computeMetrics(
      [
        job({ lead_source: "meta" }),
        job({ lead_source: "meta", stage: "booked", booked_at: IN }),
        job({ lead_source: "google", stage: "lost", booked_at: IN }), // booked then cancelled still counts as booked
        job({ lead_source: "referral", stage: "completed", booked_at: IN, completed_at: IN, final_price: "450.00" }),
        // Older lead, booked and completed this week: counts for booked + revenue, not new leads.
        job({ created_at: BEFORE, lead_source: "other", stage: "completed", booked_at: IN, completed_at: IN, final_price: 300 }),
        // Completed this week but no price yet.
        job({ created_at: BEFORE, stage: "completed", booked_at: BEFORE, completed_at: IN, final_price: null }),
        // Outside the week entirely.
        job({ created_at: BEFORE, stage: "booked", booked_at: BEFORE }),
        job({ created_at: AFTER }),
      ],
      range,
    );
    expect(m.newLeads).toBe(4);
    expect(m.booked).toBe(4);
    expect(m.bookingRate).toBeCloseTo(3 / 4);
    expect(m.revenue).toBe(750);
    expect(m.completedJobs).toBe(3);
    expect(m.completedWithoutPrice).toBe(1);
    expect(m.sources).toEqual([
      { source: "meta", label: "Meta", count: 2 },
      { source: "referral", label: "Referral", count: 1 },
      { source: "google", label: "Google", count: 1 },
      { source: "other", label: "Other", count: 0 },
    ]);
  });

  it("revenue ignores a price on a job that was moved back out of Completed", () => {
    const m = computeMetrics([job({ stage: "booked", completed_at: null, final_price: 500, booked_at: IN })], range);
    expect(m.revenue).toBe(0);
  });

  it("start is included, end is excluded", () => {
    const m = computeMetrics(
      [job({ created_at: range.start.toISOString() }), job({ created_at: range.end.toISOString() })],
      range,
    );
    expect(m.newLeads).toBe(1);
  });
});

describe("formatPercent", () => {
  it("rounds", () => expect(formatPercent(2 / 3)).toBe("67%"));
  it("dash when no leads", () => expect(formatPercent(null)).toBe("—"));
});

describe("logged completed jobs", () => {
  const range = { start: new Date("2026-11-23T05:00:00Z"), end: new Date("2026-11-30T05:00:00Z") };
  const IN = "2026-11-25T15:00:00Z";
  it("count toward booked and revenue but not new leads", () => {
    const m = computeMetrics(
      [
        { stage: "new_lead", created_at: IN, booked_at: null, completed_at: null, final_price: null, lead_source: "meta" },
        { stage: "completed", created_at: IN, booked_at: IN, completed_at: IN, final_price: 300, lead_source: "referral", logged_as_completed: true },
      ],
      range,
    );
    expect(m.newLeads).toBe(1);
    expect(m.bookingRate).toBe(0);
    expect(m.booked).toBe(1);
    expect(m.revenue).toBe(300);
    expect(m.sources.find((s) => s.source === "referral")?.count).toBe(0);
  });
});

describe("revenue by source", () => {
  const range = { start: new Date("2026-11-23T05:00:00Z"), end: new Date("2026-11-30T05:00:00Z") };
  const IN = "2026-11-25T15:00:00Z";
  const OUT = "2026-11-10T15:00:00Z";
  const done = (lead_source: AnalyticsJob["lead_source"], final_price: number | string | null, completed_at = IN): AnalyticsJob => ({
    stage: "completed", created_at: OUT, booked_at: OUT, completed_at, final_price, lead_source,
  });

  it("adds up completed jobs by where the customer came from", () => {
    const m = computeMetrics(
      [
        done("meta", 500),
        done("meta", "250.50"),
        done("referral", 300),
        done(null, 100), // unknown source counts as Other
        done("google", null), // no price yet: a job, but $0
        done("meta", 999, OUT), // completed outside the period
        { stage: "booked", created_at: IN, booked_at: IN, completed_at: null, final_price: 400, lead_source: "google" },
      ],
      range,
    );
    expect(m.revenueBySource).toEqual([
      { source: "meta", label: "Meta", amount: 750.5, jobs: 2 },
      { source: "referral", label: "Referral", amount: 300, jobs: 1 },
      { source: "google", label: "Google", amount: 0, jobs: 1 },
      { source: "other", label: "Other", amount: 100, jobs: 1 },
    ]);
    // The parts always add up to the total.
    expect(m.revenueBySource.reduce((s, r) => s + r.amount, 0)).toBe(m.revenue);
  });

  it("all zero when nothing was completed", () => {
    expect(computeMetrics([], range).revenueBySource.every((r) => r.amount === 0 && r.jobs === 0)).toBe(true);
  });
});

describe("earlier periods", () => {
  const NOW = new Date("2026-11-28T20:00:00Z"); // Sat Nov 28, 2026, 3pm ET

  it("last week", () => {
    const r = periodRange("week", NOW, undefined, -1);
    expect(r.start.toISOString()).toBe("2026-11-16T05:00:00.000Z");
    expect(r.end.toISOString()).toBe("2026-11-23T05:00:00.000Z");
  });

  it("a week back across the clock change is the right length", () => {
    const r = periodRange("week", NOW, undefined, -4); // week of Oct 26 (daylight) to Nov 2 (standard)
    expect(r.start.toISOString()).toBe("2026-10-26T04:00:00.000Z");
    expect(r.end.toISOString()).toBe("2026-11-02T05:00:00.000Z");
  });

  it("weeks back into last year", () => {
    const r = periodRange("week", NOW, undefined, -47);
    expect(r.start.toISOString()).toBe("2025-12-29T05:00:00.000Z");
  });

  it("last month", () => {
    const r = periodRange("month", NOW, undefined, -1);
    expect(r.start.toISOString()).toBe("2026-10-01T04:00:00.000Z");
    expect(r.end.toISOString()).toBe("2026-11-01T04:00:00.000Z");
  });

  it("months back into last year", () => {
    const r = periodRange("month", NOW, undefined, -11);
    expect(r.start.toISOString()).toBe("2025-12-01T05:00:00.000Z");
    expect(r.end.toISOString()).toBe("2026-01-01T05:00:00.000Z");
  });

  it("parseOffset only allows now and the past", () => {
    expect(parseOffset("-3")).toBe(-3);
    expect(parseOffset("0")).toBe(0);
    expect(parseOffset("2")).toBe(0);
    expect(parseOffset("abc")).toBe(0);
    expect(parseOffset(undefined)).toBe(0);
    expect(parseOffset("-99999")).toBe(0);
  });

  it("labels", () => {
    expect(rangeLabel("week", periodRange("week", NOW))).toBe("Nov 23 – Nov 29");
    expect(rangeLabel("month", periodRange("month", NOW))).toBe("November 2026");
    expect(rangeLabel("week", periodRange("week", NOW, undefined, -47))).toBe("Dec 29 – Jan 4");
  });
});
