"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { Vehicle } from "@/lib/vehicles";

type State = { error: string | null };
type Action = (prev: State, form: FormData) => Promise<State>;

export function VehicleForm({
  action,
  vehicle,
  submitLabel,
  cancelHref,
}: {
  action: Action;
  vehicle?: Vehicle;
  submitLabel: string;
  cancelHref: string;
}) {
  const [state, formAction, pending] = useActionState(action, { error: null });

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="year" className="label">Year</label>
        <input id="year" name="year" inputMode="numeric" maxLength={4} placeholder="e.g. 2021" defaultValue={vehicle?.year ?? ""} className="field" />
      </div>
      <div>
        <label htmlFor="make" className="label">Make</label>
        <input id="make" name="make" placeholder="e.g. Tesla" autoCapitalize="words" defaultValue={vehicle?.make ?? ""} className="field" />
      </div>
      <div>
        <label htmlFor="model" className="label">Model</label>
        <input id="model" name="model" placeholder="e.g. Model 3" autoCapitalize="words" defaultValue={vehicle?.model ?? ""} className="field" />
      </div>

      {state.error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-red-700">{state.error}</p>}

      <div className="flex gap-3 pt-2">
        <Link href={cancelHref} className="btn-secondary flex-1">Cancel</Link>
        <button type="submit" disabled={pending} className="btn-primary flex-1">
          {pending ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
