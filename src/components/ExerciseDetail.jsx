import { useEffect, useState } from "react";
import { CircleAlert, CircleCheck, ExternalLink, Trash2, Trophy } from "lucide-react";
import { api } from "../lib/api";
import { fmtShort } from "../lib/date";
import { Button, Modal, Skeleton } from "./ui";

function Section({ title, items, ordered, tone }) {
  if (!items?.length) return null;
  return (
    <section className="mt-6">
      <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">{title}</h3>
      {ordered ? (
        <ol className="space-y-2 text-sm">
          {items.map((t, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-100 text-[11px] font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">{i + 1}</span>
              <span>{t}</span>
            </li>
          ))}
        </ol>
      ) : (
        <ul className="space-y-2 text-sm">
          {items.map((t, i) => (
            <li key={i} className="flex gap-2.5">
              {tone === "bad" ? <CircleAlert size={16} className="mt-0.5 shrink-0 text-red-500" /> : <CircleCheck size={16} className="mt-0.5 shrink-0 text-emerald-500" />}
              <span>{t}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const Tag = ({ children }) => <span className="rounded-lg bg-zinc-100 px-2 py-1 text-xs capitalize text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{children}</span>;

// Form guide + ExerciseDB GIF/instructions + your history. Parent remounts per exercise (key).
export default function ExerciseDetail({ exercise, onClose, onDelete }) {
  const [edb, setEdb] = useState(null);
  const [edbState, setEdbState] = useState(exercise?.builtIn || exercise?.edbId ? "loading" : "none");
  const [history, setHistory] = useState(null);

  useEffect(() => {
    if (!exercise) return;
    api(`/days/history/${encodeURIComponent(exercise.id)}?limit=5`).then(setHistory).catch(() => setHistory([]));
    const req = exercise.edbId ? api(`/exercisedb/${exercise.edbId}`) : exercise.builtIn ? api(`/exercisedb/match/${exercise.id}`) : null;
    if (!req) return;
    req.then((d) => {
      setEdb(d);
      setEdbState(d ? "done" : "none");
    }).catch(() => setEdbState("error"));
  }, [exercise]);

  if (!exercise) return null;
  const gif = exercise.gifUrl || edb?.gifUrl;
  const best = history?.length ? history.flatMap((h) => h.sets.map((s) => ({ ...s, date: h.date }))).sort((a, b) => b.weight - a.weight)[0] : null;

  return (
    <Modal open onClose={onClose} title={exercise.name} wide>
      <div className="flex flex-col gap-5 sm:flex-row">
        <div className="shrink-0 self-center sm:self-start">
          {gif ? (
            <img src={gif} alt={`${exercise.name} demonstration`} className="h-56 w-56 rounded-2xl border border-zinc-100 bg-white object-contain dark:border-zinc-800" />
          ) : edbState === "loading" ? (
            <Skeleton className="h-56 w-56 rounded-2xl" />
          ) : null}
        </div>
        <div className="min-w-0 flex-1 text-sm">
          <div className="flex flex-wrap gap-1.5">
            <Tag>{exercise.muscleGroup}</Tag>
            {exercise.equipment && <Tag>{exercise.equipment}</Tag>}
            {exercise.defaultSets && (
              <Tag>
                {exercise.defaultSets} × {exercise.defaultReps}
              </Tag>
            )}
          </div>
          {(exercise.primaryMuscles?.length > 0 || edb?.targetMuscles) && (
            <p className="mt-3 text-zinc-500">
              <span className="font-medium text-zinc-700 dark:text-zinc-200">Works: </span>
              {(exercise.primaryMuscles?.length ? exercise.primaryMuscles : [...(edb?.targetMuscles || []), ...(edb?.secondaryMuscles || [])]).join(", ")}
            </p>
          )}
          {best && best.weight > 0 && (
            <p className="mt-3 flex items-center gap-1.5 text-zinc-600 dark:text-zinc-300">
              <Trophy size={14} className="text-amber-500" /> Recent best {best.weight} kg × {best.reps} ({fmtShort(best.date)})
            </p>
          )}
          {history?.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Your recent sessions</p>
              <ul className="mt-2 space-y-1 text-zinc-600 dark:text-zinc-300">
                {history.map((h) => (
                  <li key={h.date} className="flex gap-3">
                    <span className="w-14 shrink-0 text-zinc-400">{fmtShort(h.date)}</span>
                    <span className="tabular-nums">{h.sets.map((s) => `${s.reps}×${s.weight}`).join(", ") || "—"}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <Section title="Setup" items={exercise.setup} ordered />
      <Section title="How to do it" items={exercise.execution} ordered />
      <Section title="Form cues" items={exercise.cues} />
      <Section title="Common mistakes" items={exercise.mistakes} tone="bad" />

      {edb?.instructions?.length > 0 && !exercise.execution?.length && <Section title="How to do it" items={edb.instructions} ordered />}
      {edb?.instructions?.length > 0 && exercise.execution?.length > 0 && exercise.builtIn && (
        <details className="mt-6 rounded-2xl bg-zinc-50 p-4 dark:bg-zinc-800/50">
          <summary className="cursor-pointer text-sm font-medium">ExerciseDB steps · {edb.name}</summary>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-zinc-600 dark:text-zinc-300">
            {edb.instructions.map((s, i) => <li key={i}>{s}</li>)}
          </ol>
        </details>
      )}
      {edbState === "error" && <p className="mt-4 text-xs text-zinc-400">ExerciseDB is busy right now — the demo GIF will show next time.</p>}

      <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
        <a
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-500 transition hover:text-violet-600"
          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(exercise.name + " proper form")}`}
          target="_blank"
          rel="noreferrer"
        >
          <ExternalLink size={14} /> Watch form videos
        </a>
        {(edb || exercise.edbId) && <span className="text-xs text-zinc-400">· Demo by ExerciseDB</span>}
        {onDelete && !exercise.builtIn && (
          <Button variant="danger" size="sm" className="ml-auto" onClick={onDelete}>
            <Trash2 size={14} /> Delete
          </Button>
        )}
      </div>
    </Modal>
  );
}
