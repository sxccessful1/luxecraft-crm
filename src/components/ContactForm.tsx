"use client";

import { useActionState } from "react";
import Link from "next/link";
import { LEAD_SOURCES, type Contact } from "@/lib/contacts";
import { formatPhone } from "@/lib/phone";

type State = { error: string | null };
type Action = (prev: State, form: FormData) => Promise<State>;

export function ContactForm({
  action,
  contact,
  submitLabel,
  cancelHref,
}: {
  action: Action;
  contact?: Contact;
  submitLabel: string;
  cancelHref: string;
}) {
  const [state, formAction, pending] = useActionState(action, { error: null });

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="name" className="label">Name *</label>
        <input id="name" name="name" required autoComplete="name" defaultValue={contact?.name ?? ""} className="field" />
      </div>
      <div>
        <label htmlFor="phone" className="label">Phone</label>
        <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={formatPhone(contact?.phone)} className="field" />
      </div>
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" inputMode="email" autoComplete="email" defaultValue={contact?.email ?? ""} className="field" />
      </div>
      <div>
        <label htmlFor="address" className="label">Address</label>
        <input id="address" name="address" autoComplete="street-address" defaultValue={contact?.address ?? ""} className="field" />
      </div>

      <fieldset>
        <legend className="label">Lead source</legend>
        <div className="grid grid-cols-2 gap-2">
          {LEAD_SOURCES.map((s) => (
            <label key={s.value} className="cursor-pointer">
              <input
                type="radio"
                name="lead_source"
                value={s.value}
                defaultChecked={(contact?.lead_source ?? "other") === s.value}
                className="peer sr-only"
              />
              <span className="flex min-h-12 items-center justify-center rounded-xl border border-gray-300 text-base font-medium text-gray-700 peer-checked:border-accent peer-checked:bg-accent-soft peer-checked:text-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent/30">
                {s.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="notes" className="label">Notes</label>
        <textarea id="notes" name="notes" rows={4} defaultValue={contact?.notes ?? ""} className="field" />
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
