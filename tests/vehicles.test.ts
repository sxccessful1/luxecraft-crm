import { describe, expect, it } from "vitest";
import { parseVehicleForm, vehicleLabel, vehicleList } from "@/lib/vehicles";

function form(values: Record<string, string>) {
  const f = new FormData();
  Object.entries(values).forEach(([k, v]) => f.set(k, v));
  return f;
}

const NOW = new Date("2026-11-28T12:00:00Z");

describe("parseVehicleForm", () => {
  it("reads a full vehicle", () => {
    expect(parseVehicleForm(form({ year: "2021", make: " Tesla ", model: "Model 3" }), NOW)).toEqual({
      ok: true,
      data: { year: 2021, make: "Tesla", model: "Model 3" },
    });
  });

  it("allows make only, no year", () => {
    const r = parseVehicleForm(form({ make: "Ford", year: "" }), NOW);
    expect(r).toEqual({ ok: true, data: { year: null, make: "Ford", model: null } });
  });

  it("needs make or model", () => expect(parseVehicleForm(form({ year: "2020" }), NOW).ok).toBe(false));

  it.each(["21", "abcd", "1850", "2030"])("rejects year %s", (year) => {
    expect(parseVehicleForm(form({ make: "Ford", year }), NOW).ok).toBe(false);
  });

  it("accepts next year's models", () => expect(parseVehicleForm(form({ make: "Ford", year: "2028" }), NOW).ok).toBe(true));
});

describe("vehicleLabel", () => {
  it("joins the parts", () => {
    expect(vehicleLabel({ year: 2021, make: "Tesla", model: "Model 3" })).toBe("2021 Tesla Model 3");
  });
  it("skips blanks", () => expect(vehicleLabel({ year: null, make: "Ford", model: null })).toBe("Ford"));
});

describe("vehicleList", () => {
  it("joins several vehicles", () => {
    expect(vehicleList([{ year: 2021, make: "Tesla", model: "Model 3" }, { year: null, make: "Ford", model: "F-150" }])).toBe(
      "2021 Tesla Model 3, Ford F-150",
    );
  });
  it("null when none", () => expect(vehicleList([])).toBeNull());
});
