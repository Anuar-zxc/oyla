"use client";

import { useActionState, useState, useTransition } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { addStep, createGoal, deleteGoal, deleteStep, setGoalStatus, toggleStep } from "@/app/app/actions";
import { fmtDate } from "@/lib/format";
import type { Goal } from "@/lib/types";
import { AddPanel } from "./AddPanel";
import { Badge, Button, EmptyState, Field, Input, Select, Textarea, cx } from "./ui";

const AREAS = ["communication", "independence", "learning", "social", "regulation", "motor", "other"] as const;

function GoalForm({ childId, close }: { childId: string; close: () => void }) {
  const { d } = useI18n();
  const g = d.goals;
  const [state, action, pending] = useActionState(async (p: unknown, f: FormData) => {
    const r = await createGoal(p, f);
    if (r.ok) close();
    return r;
  }, null);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="child_id" value={childId} />
      <Field label={g.titleLabel} htmlFor="g-title" className="sm:col-span-2">
        <Input id="g-title" name="title" required maxLength={200} placeholder={g.titlePlaceholder} autoFocus />
      </Field>
      <Field label={g.area} htmlFor="g-area">
        <Select id="g-area" name="area" defaultValue="independence">
          {AREAS.map((a) => (
            <option key={a} value={a}>
              {g.areas[a]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={g.target} htmlFor="g-target" optional={d.common.optional}>
        <Input id="g-target" name="target_date" type="date" />
      </Field>
      <Field label={g.steps} htmlFor="g-steps" hint={g.stepPlaceholder} optional={d.common.optional} className="sm:col-span-2">
        <Textarea id="g-steps" name="steps" placeholder={"1…\n2…\n3…"} />
      </Field>
      <Field label={g.description} htmlFor="g-desc" optional={d.common.optional} className="sm:col-span-2">
        <Textarea id="g-desc" name="description" />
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

function GoalCard({ goal, canEdit, canDelete }: { goal: Goal; canEdit: boolean; canDelete: boolean }) {
  const { d, locale } = useI18n();
  const g = d.goals;
  const [pending, start] = useTransition();
  const [step, setStep] = useState("");
  const steps = [...goal.goal_steps].sort((a, b) => a.position - b.position);
  const done = steps.filter((s) => s.done).length;
  const pct = steps.length ? Math.round((done / steps.length) * 100) : goal.status === "achieved" ? 100 : 0;
  const statusTone = goal.status === "achieved" ? "ok" : goal.status === "paused" ? "neutral" : "primary";
  const statusLabel = goal.status === "achieved" ? g.statusAchieved : goal.status === "paused" ? g.statusPaused : g.statusActive;

  return (
    <article className={cx("rounded-[var(--radius-card)] border border-line bg-surface p-5", pending && "opacity-70")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Badge tone={statusTone}>{statusLabel}</Badge>
            <span className="text-ink-3">{g.areas[goal.area as keyof typeof g.areas] ?? goal.area}</span>
            {goal.target_date ? <span className="text-ink-3">· {fmtDate(goal.target_date, locale)}</span> : null}
          </div>
          <h3 className="mt-2 font-display text-xl font-semibold">{goal.title}</h3>
          {goal.description ? <p className="mt-1 text-[15px] text-ink-2">{goal.description}</p> : null}
        </div>
        {canEdit ? (
          <div className="flex items-center gap-1">
            <label className="sr-only" htmlFor={`st-${goal.id}`}>
              {g.status}
            </label>
            <Select
              id={`st-${goal.id}`}
              value={goal.status}
              onChange={(e) => start(() => setGoalStatus(goal.id, e.target.value as Goal["status"]))}
              className="min-h-9 w-auto py-1 text-sm"
            >
              <option value="active">{g.statusActive}</option>
              <option value="achieved">{g.statusAchieved}</option>
              <option value="paused">{g.statusPaused}</option>
            </Select>
            {canDelete ? (
              <button
                onClick={() => confirm(d.common.confirmDelete) && start(() => deleteGoal(goal.id))}
                className="grid size-9 cursor-pointer place-items-center rounded-lg text-ink-3 hover:bg-danger-soft hover:text-danger"
                aria-label={d.common.delete}
              >
                <Trash2 className="size-4" />
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {steps.length ? (
        <>
          <div className="mt-4 flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-sm text-ink-3">
              {done}/{steps.length}
            </span>
          </div>
          <ul className="mt-3 flex flex-col">
            {steps.map((s) => (
              <li key={s.id} className="group flex items-center gap-1">
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => start(() => toggleStep(s.id, !s.done))}
                  aria-pressed={s.done}
                  className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 rounded-lg px-1 text-left disabled:cursor-default"
                >
                  <span
                    aria-hidden
                    className={cx(
                      "grid size-5 shrink-0 place-items-center rounded-md border-2 transition-colors",
                      s.done ? "border-primary bg-primary text-primary-ink" : "border-line-strong",
                    )}
                  >
                    {s.done ? <Check className="size-3.5" strokeWidth={3} /> : null}
                  </span>
                  <span className={cx("text-[15px]", s.done ? "text-ink-3 line-through" : "text-ink")}>{s.title}</span>
                </button>
                {canEdit ? (
                  <button
                    onClick={() => start(() => deleteStep(s.id))}
                    className="grid size-9 cursor-pointer place-items-center rounded-lg text-ink-3 opacity-0 hover:text-danger group-hover:opacity-100 focus:opacity-100"
                    aria-label={d.common.delete}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {canEdit ? (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const t = step.trim();
            if (!t) return;
            start(async () => {
              await addStep(goal.id, t);
              setStep("");
            });
          }}
        >
          <label className="sr-only" htmlFor={`ns-${goal.id}`}>
            {g.addStep}
          </label>
          <Input id={`ns-${goal.id}`} value={step} onChange={(e) => setStep(e.target.value)} placeholder={g.stepPlaceholder} maxLength={200} />
          <Button type="submit" variant="secondary" aria-label={g.addStep}>
            <Plus className="size-4" />
          </Button>
        </form>
      ) : null}
    </article>
  );
}

export function GoalsBoard({ childId, goals, canAdd, family, me }: { childId: string; goals: Goal[]; canAdd: boolean; family: boolean; me: string }) {
  const { d } = useI18n();
  const order = { active: 0, paused: 1, achieved: 2 } as const;
  const sorted = [...goals].sort((a, b) => order[a.status] - order[b.status]);
  return (
    <div className="flex flex-col gap-4">
      {canAdd ? <AddPanel label={d.goals.add}>{(close) => <GoalForm childId={childId} close={close} />}</AddPanel> : null}
      {sorted.length ? (
        sorted.map((g) => <GoalCard key={g.id} goal={g} canEdit={canAdd} canDelete={family || g.created_by === me} />)
      ) : (
        <EmptyState text={d.goals.empty} />
      )}
    </div>
  );
}
