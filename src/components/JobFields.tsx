import type { Job } from "@/lib/jobs";
import { vehicleLabel, type Vehicle } from "@/lib/vehicles";

const SERVICE_IDEAS = ["Full detail", "Interior detail", "Exterior detail", "Ceramic coating", "Paint correction", "Maintenance wash"];

/** The job fields, shared by the New lead, New job and Edit job forms. */
export function JobFields({
  job,
  vehicles,
  selectedVehicleIds,
  showPrice = true,
  completedOn,
}: {
  job?: Job;
  vehicles?: Vehicle[];
  /** Vehicles already on the job (edit). Leave out for a new job: a lone vehicle is pre-ticked. */
  selectedVehicleIds?: string[];
  showPrice?: boolean;
  /**
   * Log-a-finished-job form: pass today's date (YYYY-MM-DD, Eastern). Shows
   * "Price paid" (required) and "Date done" (defaults to today, no future dates)
   * instead of quote / appointment.
   */
  completedOn?: string;
}) {
  return (
    <>
      <div>
        <label htmlFor="service" className="label">Service</label>
        <input id="service" name="service" list="service-ideas" placeholder="e.g. Full detail" defaultValue={job?.service ?? ""} className="field" />
        <datalist id="service-ideas">
          {SERVICE_IDEAS.map((s) => <option key={s} value={s} />)}
        </datalist>
      </div>

      {vehicles && vehicles.length > 0 && (
        <fieldset>
          <legend className="label">Vehicles {vehicles.length > 1 && <span className="font-normal text-gray-500">(tap all that apply)</span>}</legend>
          <div className="space-y-2">
            {vehicles.map((v) => (
              <label key={v.id} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-gray-300 px-4 has-[:checked]:border-accent has-[:checked]:bg-accent-soft">
                <input
                  type="checkbox"
                  name="vehicle_ids"
                  value={v.id}
                  defaultChecked={selectedVehicleIds ? selectedVehicleIds.includes(v.id) : vehicles.length === 1}
                  className="size-5 accent-accent"
                />
                <span className="text-base text-gray-900">{vehicleLabel(v)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {completedOn ? (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="final_price" className="label">Price paid ($) *</label>
            <input id="final_price" name="final_price" inputMode="decimal" required placeholder="e.g. 350" className="field" />
          </div>
          <div>
            <label htmlFor="scheduled_date" className="label">Date done</label>
            <input id="scheduled_date" name="scheduled_date" type="date" required defaultValue={completedOn} max={completedOn} className="field" />
          </div>
        </div>
      ) : (
        <>
          <div className={showPrice ? "grid grid-cols-2 gap-3" : ""}>
            <div>
              <label htmlFor="quote_amount" className="label">Quote ($)</label>
              <input id="quote_amount" name="quote_amount" inputMode="decimal" placeholder="e.g. 350" defaultValue={job?.quote_amount ?? ""} className="field" />
            </div>
            {showPrice && (
              <div>
                <label htmlFor="final_price" className="label">Final price ($)</label>
                <input id="final_price" name="final_price" inputMode="decimal" placeholder="When paid" defaultValue={job?.final_price ?? ""} className="field" />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="scheduled_date" className="label">Appointment date</label>
            <input id="scheduled_date" name="scheduled_date" type="date" defaultValue={job?.scheduled_date ?? ""} className="field" />
          </div>
        </>
      )}
    </>
  );
}
