"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "./ui";

/** A button that unfolds into a form card. The form gets a close callback. */
export function AddPanel({
  label,
  title,
  children,
  defaultOpen = false,
}: {
  label: string;
  title?: string;
  children: (close: () => void) => React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  if (!open)
    return (
      <Button onClick={() => setOpen(true)}>
        <Plus className="size-4" aria-hidden /> {label}
      </Button>
    );
  return (
    <div className="rise w-full rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-[var(--shadow-soft)] sm:p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">{title ?? label}</h2>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close"
          className="grid size-10 cursor-pointer place-items-center rounded-xl text-ink-3 hover:bg-surface-2 hover:text-ink"
        >
          <X className="size-5" />
        </button>
      </div>
      {children(() => setOpen(false))}
    </div>
  );
}
