import type { Job } from "@/lib/jobs";
import { vehicleLabel, type Vehicle } from "@/lib/vehicles";

const SERVICE_IDEAS = ["Full detail", "Interior detail", "Exterior detail", "Ceramic coating", "Paint correction", "Maintenance wash"];

/** The job fields, shared by the New lead, New job and Edit job forms. */
export function JobFields({
  job,
  vehicles,
  showPrice = true,
}: {
  job?: Job;
  vehicles?: Vehicle[];
  showPrice?: boolean;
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
        <div>
          <label htmlFor="vehicle_id" className="label">Vehicle</label>
          <select id="vehicle_id" name="vehicle_id" defaultValue={job ? (job.vehicle_id ?? "") : vehicles.length === 1 ? vehicles[0].id : ""} className="field">
            <option value="">No vehicle</option>
            {vehicles.map((v) => <option key={v.id} value={v.id}>{vehicleLabel(v)}</option>)}
          </select>
        </div>
      )}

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
  );
}
