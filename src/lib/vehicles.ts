import { formText } from "./form";

export type Vehicle = {
  id: string;
  contact_id: string;
  year: number | null;
  make: string | null;
  model: string | null;
  created_at: string;
};

export type VehicleInput = Pick<Vehicle, "year" | "make" | "model">;

/** "2021 Tesla Model 3" */
export function vehicleLabel(v: Pick<Vehicle, "year" | "make" | "model">): string {
  return [v.year, v.make, v.model].filter(Boolean).join(" ");
}

/** "2021 Tesla Model 3, 2019 Ford F-150" — or null when there are none. */
export function vehicleList(vehicles: Pick<Vehicle, "year" | "make" | "model">[]): string | null {
  return vehicles.length > 0 ? vehicles.map(vehicleLabel).join(", ") : null;
}

export type VehicleParseResult = { ok: true; data: VehicleInput } | { ok: false; error: string };

export function parseVehicleForm(form: FormData, now = new Date()): VehicleParseResult {
  const make = formText(form, "make");
  const model = formText(form, "model");
  if (!make && !model) return { ok: false, error: "Enter at least the make or the model." };

  const rawYear = formText(form, "year");
  let year: number | null = null;
  if (rawYear) {
    const maxYear = now.getFullYear() + 2;
    if (!/^\d{4}$/.test(rawYear) || Number(rawYear) < 1900 || Number(rawYear) > maxYear) {
      return { ok: false, error: `Year should be 4 digits, like ${now.getFullYear()}.` };
    }
    year = Number(rawYear);
  }

  return { ok: true, data: { year, make, model } };
}
