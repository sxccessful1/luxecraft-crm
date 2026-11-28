"use client";

import { useActionState } from "react";
import Link from "next/link";

type State = { error: string | null };
type Action = (prev: State, form: FormData) => Promise<State>;

/** A form wrapper with an error message and Cancel / Save buttons. */
export function ActionForm({
  action,
  submitLabel,
  cancelHref,
  children,
}: {
  action: Action;
  submitLabel: string;
  cancelHref: string;
  children: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, { error: null });
  return (
    <form action={formAction} className="space-y-4">
      {children}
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
