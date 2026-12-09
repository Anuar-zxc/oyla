"use client";

import { useActionState, useState, useTransition } from "react";
import { Check, RotateCcw, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n";
import { completeTask, createTask, deleteTask, reopenTask } from "@/app/app/actions";
import { fmtDate } from "@/lib/format";
import type { Task } from "@/lib/types";
import { AddPanel } from "./AddPanel";
import { Button, EmptyState, Field, Input, Textarea, cx } from "./ui";

function TaskForm({ childId, close }: { childId: string; close: () => void }) {
  const { d } = useI18n();
  const t = d.tasks;
  const [state, action, pending] = useActionState(async (p: unknown, f: FormData) => {
    const r = await createTask(p, f);
    if (r.ok) close();
    return r;
  }, null);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-[1fr_200px]">
      <input type="hidden" name="child_id" value={childId} />
      <Field label={t.titleLabel} htmlFor="t-title">
        <Input id="t-title" name="title" required maxLength={300} placeholder={t.titlePlaceholder} autoFocus />
      </Field>
      <Field label={t.due} htmlFor="t-due" optional={d.common.optional}>
        <Input id="t-due" name="due_on" type="date" />
      </Field>
      <Field label={t.description} htmlFor="t-desc" optional={d.common.optional} className="sm:col-span-2">
        <Textarea id="t-desc" name="description" />
      </Field>
      {state && !state.ok ? <p className="text-sm text-danger sm:col-span-2">{d.common.error}</p> : null}
      <div className="sm:col-span-2">
        <Button type="submit" loading={pending}>
          {d.common.save}
        </Button>
      </div>
    </form>
  );
}

function TaskCard({ task, names, me, canComplete, canManage }: { task: Task; names: Record<string, string>; me: string; canComplete: boolean; canManage: boolean }) {
  const { d, locale } = useI18n();
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const done = task.status === "done";
  const from = task.created_by ? (task.created_by === me ? d.common.you : names[task.created_by] ?? "—") : "—";
  return (
    <article className={cx("rounded-[var(--radius-card)] border border-line bg-surface p-4", pending && "opacity-60")}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-ink-3">
            {fmt(d.tasks.from, { name: from })}
            {task.due_on ? ` · ${d.tasks.due} ${fmtDate(task.due_on, locale)}` : ""}
          </p>
          <h3 className={cx("mt-1 font-display text-lg font-semibold", done && "text-ink-2")}>{task.title}</h3>
          {task.description ? <p className="mt-1 whitespace-pre-line text-[15px] text-ink-2">{task.description}</p> : null}
          {done && task.done_note ? (
            <p className="mt-2 rounded-lg bg-ok-soft px-3 py-2 text-[15px] text-ok">
              <span className="font-medium">{d.tasks.doneNote}:</span> {task.done_note}
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-1">
          {done && canComplete ? (
            <button
              onClick={() => start(() => reopenTask(task.id))}
              className="grid size-9 cursor-pointer place-items-center rounded-lg text-ink-3 hover:bg-surface-2 hover:text-ink"
              aria-label={d.common.back}
            >
              <RotateCcw className="size-4" />
            </button>
          ) : null}
          {canManage ? (
            <button
              onClick={() => confirm(d.common.confirmDelete) && start(() => deleteTask(task.id))}
              className="grid size-9 cursor-pointer place-items-center rounded-lg text-ink-3 hover:bg-danger-soft hover:text-danger"
              aria-label={d.common.delete}
            >
              <Trash2 className="size-4" />
            </button>
          ) : null}
        </div>
      </div>
      {!done && canComplete ? (
        noteOpen ? (
          <form
            className="mt-3 flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              start(() => completeTask(task.id, note));
            }}
          >
            <label className="sr-only" htmlFor={`n-${task.id}`}>
              {d.tasks.doneNote}
            </label>
            <Input id={`n-${task.id}`} value={note} onChange={(e) => setNote(e.target.value)} placeholder={d.tasks.doneNotePlaceholder} maxLength={2000} autoFocus />
            <Button type="submit" loading={pending}>
              <Check className="size-4" aria-hidden /> {d.tasks.markDone}
            </Button>
          </form>
        ) : (
          <Button variant="secondary" size="sm" className="mt-3" onClick={() => setNoteOpen(true)}>
            <Check className="size-4" aria-hidden /> {d.tasks.markDone}
          </Button>
        )
      ) : null}
    </article>
  );
}

export function TasksBoard({
  childId,
  tasks,
  names,
  me,
  canAdd,
  family,
}: {
  childId: string;
  tasks: Task[];
  names: Record<string, string>;
  me: string;
  canAdd: boolean;
  family: boolean;
}) {
  const { d } = useI18n();
  const open = tasks.filter((t) => t.status === "open");
  const done = tasks.filter((t) => t.status === "done");
  return (
    <div className="flex flex-col gap-6">
      {canAdd ? <AddPanel label={d.tasks.add}>{(close) => <TaskForm childId={childId} close={close} />}</AddPanel> : null}
      <section>
        <h2 className="mb-3 text-lg font-semibold">{d.tasks.open}</h2>
        {open.length ? (
          <div className="flex flex-col gap-3">
            {open.map((t) => (
              <TaskCard key={t.id} task={t} names={names} me={me} canComplete={family || t.created_by === me} canManage={family || t.created_by === me} />
            ))}
          </div>
        ) : (
          <EmptyState text={d.tasks.empty} />
        )}
      </section>
      {done.length ? (
        <section>
          <h2 className="mb-3 text-lg font-semibold">{d.tasks.completed}</h2>
          <div className="flex flex-col gap-3">
            {done.map((t) => (
              <TaskCard key={t.id} task={t} names={names} me={me} canComplete={family || t.created_by === me} canManage={family || t.created_by === me} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
