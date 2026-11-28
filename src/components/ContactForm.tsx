"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { Contact } from "@/lib/contacts";
import { formatPhone } from "@/lib/phone";
import { LeadSourcePicker } from "./LeadSourcePicker";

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

      <LeadSourcePicker defaultValue={contact?.lead_source ?? "other"} />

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
