import { describe, expect, it } from "vitest";
import { formatMoney, parseCompletedJobForm, parseJobForm, parseMoney, reopenStage, stageChangePatch } from "@/lib/jobs";

const NOW = new Date("2026-11-28T15:00:00Z");
const TS = NOW.toISOString();
const EARLIER = "2026-11-20T15:00:00.000Z";

describe("stageChangePatch", () => {
  it("does nothing when the stage is the same", () => {
    expect(stageChangePatch({ stage: "quoted", booked_at: null }, "quoted", NOW)).toEqual({});
  });

  it("moving forward through early stages just updates the stage", () => {
    expect(stageChangePatch({ stage: "new_lead", booked_at: null }, "contacted", NOW)).toEqual({
      stage: "contacted", stage_changed_at: TS, booked_at: null, completed_at: null,
    });
  });

  it("sets booked date when booked", () => {
    expect(stageChangePatch({ stage: "quoted", booked_at: null }, "booked", NOW)).toMatchObject({ booked_at: TS, completed_at: null });
  });

  it("keeps the original booked date when completed", () => {
    const p = stageChangePatch({ stage: "booked", booked_at: EARLIER }, "completed", NOW);
    expect(p.booked_at).toBeUndefined();
    expect(p.completed_at).toBe(TS);
  });

  it("jumping straight to completed also counts as booked", () => {
    expect(stageChangePatch({ stage: "new_lead", booked_at: null }, "completed", NOW)).toMatchObject({ booked_at: TS, completed_at: TS });
  });

  it("moving back from completed clears completed date", () => {
    expect(stageChangePatch({ stage: "completed", booked_at: EARLIER }, "booked", NOW)).toMatchObject({ completed_at: null });
  });

  it("moving back before booked clears booked date", () => {
    expect(stageChangePatch({ stage: "booked", booked_at: EARLIER }, "quoted", NOW)).toMatchObject({ booked_at: null });
  });

  it("marking lost remembers where it was and keeps booked date", () => {
    const p = stageChangePatch({ stage: "booked", booked_at: EARLIER }, "lost", NOW);
    expect(p).toEqual({ stage: "lost", stage_changed_at: TS, stage_before_lost: "booked", lost_at: TS });
  });

  it("reopening clears lost markers", () => {
    expect(stageChangePatch({ stage: "lost", booked_at: null }, "quoted", NOW)).toMatchObject({
      stage: "quoted", lost_at: null, stage_before_lost: null,
    });
  });
});

describe("reopenStage", () => {
  it("goes back to the previous stage", () => expect(reopenStage({ stage_before_lost: "quoted" })).toBe("quoted"));
  it("defaults to New Lead", () => expect(reopenStage({ stage_before_lost: null })).toBe("new_lead"));
});

describe("parseMoney", () => {
  it.each([
    ["250", 250], ["$1,500", 1500], [" 99.5 ", 99.5], ["$0", 0], ["1500.00", 1500],
  ])("%s -> %s", (input, out) => expect(parseMoney(input)).toEqual({ ok: true, value: out }));
  it("empty is null", () => expect(parseMoney("")).toEqual({ ok: true, value: null }));
  it.each(["abc", "-5", "1.234", "1e5"])("rejects %s", (input) => expect(parseMoney(input).ok).toBe(false));
});

describe("formatMoney", () => {
  it("whole dollars", () => expect(formatMoney(1500)).toBe("$1,500"));
  it("cents", () => expect(formatMoney(99.5)).toBe("$99.50"));
  it("string from database", () => expect(formatMoney("250.00")).toBe("$250"));
  it("empty", () => expect(formatMoney(null)).toBe(""));
});

describe("parseJobForm", () => {
  function form(values: Record<string, string>) {
    const f = new FormData();
    Object.entries(values).forEach(([k, v]) => f.set(k, v));
    return f;
  }

  const V1 = "11111111-1111-4111-8111-111111111111";
  const V2 = "22222222-2222-4222-8222-222222222222";

  it("reads a job", () => {
    expect(parseJobForm(form({ service: "Full detail", quote_amount: "$350", scheduled_date: "2026-12-03" }))).toEqual({
      ok: true,
      data: { service: "Full detail", quote_amount: 350, final_price: null, scheduled_date: "2026-12-03", notes: null },
      vehicleIds: [],
    });
  });

  it("reads several ticked vehicles, ignoring repeats", () => {
    const f = form({ service: "Full detail" });
    [V1, V2, V1].forEach((v) => f.append("vehicle_ids", v));
    const r = parseJobForm(f);
    expect(r.ok && r.vehicleIds).toEqual([V1, V2]);
  });

  it("reads job notes from a different box when asked", () => {
    const r = parseJobForm(form({ notes: "contact note", job_notes: "job note" }), "job_notes");
    expect(r.ok && r.data.notes).toBe("job note");
  });

  it("rejects a bad quote", () => expect(parseJobForm(form({ quote_amount: "lots" })).ok).toBe(false));
  it("rejects a bad date", () => expect(parseJobForm(form({ scheduled_date: "12/03" })).ok).toBe(false));
  it("rejects a bad vehicle id", () => {
    const f = form({});
    f.append("vehicle_ids", "x");
    expect(parseJobForm(f).ok).toBe(false);
  });
});

describe("parseCompletedJobForm", () => {
  function form(values: Record<string, string>) {
    const f = new FormData();
    Object.entries(values).forEach(([k, v]) => f.set(k, v));
    return f;
  }
  // Sun Nov 29, 2026, 2:00 PM Eastern
  const NOW = new Date("2026-11-29T19:00:00Z");

  it("a job done today is Completed now, with its price", () => {
    const r = parseCompletedJobForm(form({ service: "Full detail", final_price: "$450", scheduled_date: "2026-11-29" }), NOW);
    expect(r).toEqual({
      ok: true,
      vehicleIds: [],
      data: {
        service: "Full detail",
        final_price: 450,
        scheduled_date: "2026-11-29",
        notes: null,
        stage: "completed",
        logged_as_completed: true,
        completed_at: NOW.toISOString(),
        booked_at: NOW.toISOString(),
        stage_changed_at: NOW.toISOString(),
      },
    });
  });

  it("no date means today", () => {
    const r = parseCompletedJobForm(form({ final_price: "100" }), NOW);
    expect(r.ok && r.data.scheduled_date).toBe("2026-11-29");
  });

  it("an earlier day is stamped at noon Eastern that day", () => {
    const r = parseCompletedJobForm(form({ final_price: "100", scheduled_date: "2026-11-20" }), NOW);
    expect(r.ok && r.data.completed_at).toBe("2026-11-20T17:00:00.000Z");
  });

  it("summer dates use daylight time", () => {
    const r = parseCompletedJobForm(form({ final_price: "100", scheduled_date: "2026-07-04" }), NOW);
    expect(r.ok && r.data.completed_at).toBe("2026-07-04T16:00:00.000Z");
  });

  it("late evening Eastern is still today, not tomorrow (UTC)", () => {
    const lateNight = new Date("2026-11-30T03:30:00Z"); // Nov 29, 10:30 PM Eastern
    const r = parseCompletedJobForm(form({ final_price: "100", scheduled_date: "2026-11-29" }), lateNight);
    expect(r.ok && r.data.completed_at).toBe(lateNight.toISOString());
  });

  it("needs a price", () => {
    expect(parseCompletedJobForm(form({ service: "Full detail" }), NOW)).toEqual({ ok: false, error: "Enter the price you were paid." });
  });

  it("rejects a future date", () => {
    expect(parseCompletedJobForm(form({ final_price: "100", scheduled_date: "2026-11-30" }), NOW).ok).toBe(false);
  });

  it("keeps ticked vehicles", () => {
    const f = form({ final_price: "100" });
    f.append("vehicle_ids", "11111111-1111-4111-8111-111111111111");
    const r = parseCompletedJobForm(f, NOW);
    expect(r.ok && r.vehicleIds).toEqual(["11111111-1111-4111-8111-111111111111"]);
  });
});
