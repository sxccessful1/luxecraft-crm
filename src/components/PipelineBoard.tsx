"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { formatMoney, STAGES, stageChangePatch, type OpenStage, type Stage } from "@/lib/jobs";
import type { JobWithRefs } from "@/lib/jobQueries";
import { vehicleLabel } from "@/lib/vehicles";
import { formatDay } from "@/lib/dates";
import { moveJob } from "@/app/(app)/jobs/actions";

export function PipelineBoard({ initialJobs }: { initialJobs: JobWithRefs[] }) {
  const [jobs, setJobs] = useState(initialJobs);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  // Keep in sync when the server sends fresh data (e.g. after adding a lead).
  const [lastInitial, setLastInitial] = useState(initialJobs);
  if (lastInitial !== initialJobs) {
    setLastInitial(initialJobs);
    setJobs(initialJobs);
  }

  // Press and hold ~0.25s to pick up a card on a phone, so normal swiping still scrolls.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  );

  function move(jobId: string, next: Stage) {
    const before = jobs;
    const job = jobs.find((j) => j.id === jobId);
    if (!job || job.stage === next) return;

    const patch = stageChangePatch(job, next);
    setJobs((list) =>
      next === "lost" ? list.filter((j) => j.id !== jobId) : list.map((j) => (j.id === jobId ? { ...j, ...patch } : j)),
    );
    setMessage(next === "lost" ? `${job.contact?.name ?? "Lead"} moved to Lost.` : null);

    startTransition(async () => {
      const res = await moveJob(jobId, next).catch(() => ({ ok: false }));
      if (!res.ok) {
        setJobs(before);
        setMessage("Couldn't move that card. Check your connection and try again.");
      }
    });
  }

  function onDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
    navigator.vibrate?.(15);
  }

  function onDragEnd(e: DragEndEvent) {
    setActiveId(null);
    if (e.over) move(String(e.active.id), e.over.id as OpenStage);
  }

  const active = activeId ? jobs.find((j) => j.id === activeId) : null;

  // Spoken messages for screen readers: use names, not internal IDs.
  const nameOf = (id: string | number) => jobs.find((j) => j.id === id)?.contact?.name ?? "Card";
  const stageOf = (id: string | number | undefined) => STAGES.find((s) => s.value === id)?.label ?? "";
  const announcements = {
    onDragStart: ({ active: a }: { active: { id: string | number } }) => `Picked up ${nameOf(a.id)}.`,
    onDragOver: ({ active: a, over }: { active: { id: string | number }; over: { id: string | number } | null }) =>
      over ? `${nameOf(a.id)} is over ${stageOf(over.id)}.` : undefined,
    onDragEnd: ({ active: a, over }: { active: { id: string | number }; over: { id: string | number } | null }) =>
      over ? `${nameOf(a.id)} moved to ${stageOf(over.id)}.` : `${nameOf(a.id)} was not moved.`,
    onDragCancel: ({ active: a }: { active: { id: string | number } }) => `${nameOf(a.id)} was not moved.`,
  };

  return (
    <>
      {message && (
        <p role="status" className="mx-4 mb-3 rounded-xl bg-gray-100 px-4 py-3 text-sm text-gray-800">{message}</p>
      )}
      <DndContext
        sensors={sensors}
        accessibility={{ announcements }}
        onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setActiveId(null)}>
        <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 [scrollbar-width:none]">
          {STAGES.map((s) => (
            <Column
              key={s.value}
              stage={s.value}
              label={s.label}
              jobs={jobs.filter((j) => j.stage === s.value)}
              onMove={move}
            />
          ))}
        </div>
        <DragOverlay>{active ? <CardBody job={active} lifted /> : null}</DragOverlay>
      </DndContext>
    </>
  );
}

function Column({
  stage,
  label,
  jobs,
  onMove,
}: {
  stage: OpenStage;
  label: string;
  jobs: JobWithRefs[];
  onMove: (id: string, next: Stage) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const total = jobs.reduce((sum, j) => sum + Number((stage === "completed" ? j.final_price : null) ?? j.quote_amount ?? 0), 0);

  return (
    <section
      ref={setNodeRef}
      aria-label={label}
      className={`flex w-[82vw] max-w-xs shrink-0 snap-start flex-col rounded-2xl p-2 transition-colors sm:w-72 ${isOver ? "bg-accent-soft ring-2 ring-accent" : "bg-gray-50"}`}
    >
      <header className="flex items-baseline justify-between px-2 pb-2 pt-1">
        <h2 className="text-base font-bold text-gray-900">
          {label} <span className="font-medium text-gray-500">{jobs.length}</span>
        </h2>
        {total > 0 && <span className="text-sm font-medium text-gray-500">{formatMoney(total)}</span>}
      </header>
      <ul className="flex min-h-40 flex-col gap-2">
        {jobs.map((j) => <Card key={j.id} job={j} onMove={onMove} />)}
        {jobs.length === 0 && (
          <li className="flex min-h-24 items-center justify-center rounded-xl border-2 border-dashed border-gray-200 px-3 text-center text-sm text-gray-400">
            Drop a card here
          </li>
        )}
      </ul>
    </section>
  );
}

function Card({ job, onMove }: { job: JobWithRefs; onMove: (id: string, next: Stage) => void }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: job.id });

  return (
    <li ref={setNodeRef} className={isDragging ? "opacity-30" : ""}>
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <Link
          href={`/jobs/${job.id}`}
          {...listeners}
          {...attributes}
          className="block touch-manipulation px-3 pb-2 pt-3 active:bg-gray-50"
          aria-roledescription="draggable card"
        >
          <CardText job={job} />
        </Link>
        <div className="border-t border-gray-100 px-2 py-1">
          <label className="sr-only" htmlFor={`move-${job.id}`}>Move {job.contact?.name} to</label>
          <select
            id={`move-${job.id}`}
            value=""
            onChange={(e) => e.target.value && onMove(job.id, e.target.value as Stage)}
            className="min-h-11 w-full cursor-pointer appearance-none bg-transparent px-1 text-sm font-semibold text-accent"
          >
            <option value="">Move to…</option>
            {STAGES.filter((s) => s.value !== job.stage).map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
            <option value="lost">Mark as lost</option>
          </select>
        </div>
      </div>
    </li>
  );
}

function CardBody({ job, lifted }: { job: JobWithRefs; lifted?: boolean }) {
  return (
    <div className={`rounded-xl border border-gray-200 bg-white px-3 py-3 ${lifted ? "rotate-1 shadow-xl" : "shadow-sm"}`}>
      <CardText job={job} />
    </div>
  );
}

function CardText({ job }: { job: JobWithRefs }) {
  const amount = job.stage === "completed" && job.final_price !== null ? job.final_price : job.quote_amount;
  const details = [job.service, job.vehicle ? vehicleLabel(job.vehicle) : null].filter(Boolean).join(" · ");
  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="truncate text-base font-semibold text-gray-900">{job.contact?.name ?? "Customer"}</p>
        {amount !== null && <p className="shrink-0 text-base font-semibold text-gray-900">{formatMoney(amount)}</p>}
      </div>
      {details && <p className="mt-0.5 truncate text-sm text-gray-600">{details}</p>}
      {job.scheduled_date && <p className="mt-0.5 text-sm text-accent">{formatDay(job.scheduled_date)}</p>}
    </>
  );
}
