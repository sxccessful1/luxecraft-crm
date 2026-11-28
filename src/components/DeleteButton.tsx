"use client";

import { useTransition } from "react";

export function DeleteButton({ onDelete, label, confirmText }: { onDelete: () => Promise<void>; label: string; confirmText: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className="btn-danger w-full"
      onClick={() => {
        if (window.confirm(confirmText)) start(() => onDelete());
      }}
    >
      {pending ? "Deleting…" : label}
    </button>
  );
}
