import { LEAD_SOURCES } from "@/lib/contacts";

export function LeadSourcePicker({ defaultValue = "other" }: { defaultValue?: string }) {
  return (
    <fieldset>
      <legend className="label">Lead source</legend>
      <div className="grid grid-cols-2 gap-2">
        {LEAD_SOURCES.map((s) => (
          <label key={s.value} className="cursor-pointer">
            <input type="radio" name="lead_source" value={s.value} defaultChecked={defaultValue === s.value} className="peer sr-only" />
            <span className="flex min-h-12 items-center justify-center rounded-xl border border-gray-300 text-base font-medium text-gray-700 peer-checked:border-accent peer-checked:bg-accent-soft peer-checked:text-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent/30">
              {s.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
