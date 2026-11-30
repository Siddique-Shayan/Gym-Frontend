import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import {
  ArrowDown, ArrowLeft, ArrowUp, Check, ChevronLeft, ChevronRight, CloudCheck, HeartPulse, Info, Loader2, NotebookPen, Plus, Repeat2, Scale, Sparkles, Trash2, Trophy, X,
} from "lucide-react";
import { api } from "../lib/api";
import { useStore } from "../lib/storeContext";
import { toPayload } from "../lib/dayApi";
import { ALL_TYPES, OFF_TYPES, MUSCLE_GROUPS } from "../lib/constants";
import { addDays, fmtLong, fmtShort, fromKey, todayKey } from "../lib/date";
import { cx, inputCls, textareaCls } from "../lib/cx";
import { Button, Card, ErrorNote, ExerciseThumb, Pill, Spinner } from "../components/ui";
import ExercisePicker from "../components/ExercisePicker";
import ExerciseDetail from "../components/ExerciseDetail";
import SessionClock from "../components/SessionClock";

const EMPTY = { dayTypes: [], exercises: [], cardio: [], bodyWeight: "", notes: "", clockIn: null, clockOut: null };
const num = (v) => (v === "" || v === null || v === undefined ? "" : Number(v));
const uid = () => Math.random().toString(36).slice(2);
const parseReps = (r) => {
  const n = parseInt(String(r), 10);
  return Number.isFinite(n) ? n : 10;
};
const newEntry = (ex) => ({
  _key: uid(),
  exerciseId: ex.id,
  name: ex.name,
  muscleGroup: ex.muscleGroup,
  sets: Array.from({ length: ex.defaultSets || 3 }, () => ({ reps: parseReps(ex.defaultReps), weight: 0, done: false })),
  notes: "",
});
const hydrate = (d) =>
  d
    ? { ...EMPTY, ...d, bodyWeight: d.bodyWeight ?? "", exercises: d.exercises.map((e) => ({ ...e, _key: uid() })), cardio: d.cardio.map((c) => ({ ...c, _key: uid() })) }
    : { ...EMPTY };

// Keyed by date so every day starts with fresh state
export default function DayRoute() {
  const { date } = useParams();
  return <Day key={date} date={date} />;
}

function Day({ date }) {
  const nav = useNavigate();
  const { plan, exerciseMap, cardioTypes, startRest } = useStore();
  const [day, setDay] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [status, setStatus] = useState("idle"); // idle | dirty | saving | saved | error
  const [picker, setPicker] = useState(false);
  const [detail, setDetail] = useState(null);
  const [lastTimes, setLastTimes] = useState({});
  const [prs, setPrs] = useState(null);
  const [lastSession, setLastSession] = useState(undefined);
  const saveTimer = useRef(null);
  const latest = useRef(null);
  const prToasted = useRef(new Set());

  const planned = plan?.weekly?.[fromKey(date).getDay()] || [];

  useEffect(() => {
    api(`/days/${date}`).then((d) => setDay(hydrate(d))).catch((e) => setLoadError(e.message));
    api(`/days/stats?today=${todayKey()}`).then((s) => setPrs(s.prs)).catch(() => setPrs({}));
  }, [date]);

  // "Last time" hints per exercise
  const ids = day?.exercises.map((e) => e.exerciseId).join(",");
  useEffect(() => {
    if (!ids) return;
    ids.split(",").forEach((id) => {
      if (lastTimes[id] !== undefined) return;
      api(`/days/history/${encodeURIComponent(id)}?before=${date}&limit=1`)
        .then((h) => setLastTimes((m) => ({ ...m, [id]: h[0] || null })))
        .catch(() => {});
    });
  }, [ids, date]); // eslint-disable-line react-hooks/exhaustive-deps

  // Last session with the same day type (for "repeat")
  const typesKey = day?.dayTypes.filter((t) => !OFF_TYPES.includes(t)).join(",");
  useEffect(() => {
    if (!typesKey) return;
    api(`/days/last?types=${encodeURIComponent(typesKey)}&before=${date}`)
      .then((d) => setLastSession(d))
      .catch(() => setLastSession(null));
  }, [typesKey, date]);

  const persist = useCallback(async () => {
    const d = latest.current;
    if (!d) return;
    saveTimer.current = null;
    setStatus("saving");
    try {
      await api(`/days/${date}`, { method: "PUT", body: toPayload(d) });
      if (latest.current === d) setStatus("saved");
    } catch (e) {
      setStatus("error");
      toast.error(`Couldn't save: ${e.message}`);
    }
  }, [date]);

  // Autosave 700ms after the last change; flush when leaving the page
  const update = (fn, { immediate } = {}) => {
    setDay((prev) => {
      const next = fn(prev);
      latest.current = next;
      return next;
    });
    setStatus("dirty");
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(persist, immediate ? 0 : 700);
  };
  useEffect(
    () => () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
        persist();
      }
    },
    [persist]
  );

  if (loadError) return <ErrorNote error={loadError} />;
  if (!day) return <Spinner />;

  const isOff = day.dayTypes.some((t) => OFF_TYPES.includes(t));

  const toggleType = (t) =>
    update((d) => {
      let types = d.dayTypes.includes(t) ? d.dayTypes.filter((x) => x !== t) : [...d.dayTypes, t];
      if (OFF_TYPES.includes(t) && types.includes(t)) types = [t];
      else if (!OFF_TYPES.includes(t)) types = types.filter((x) => !OFF_TYPES.includes(x));
      return { ...d, dayTypes: types };
    });

  const templateIds = [...new Set(day.dayTypes.flatMap((t) => plan?.templates?.[t] || []))].filter(
    (id) => exerciseMap[id] && !day.exercises.some((e) => e.exerciseId === id)
  );
  const addTemplate = () => {
    update((d) => ({ ...d, exercises: [...d.exercises, ...templateIds.map((id) => newEntry(exerciseMap[id]))] }));
    toast.success(`Added ${templateIds.length} exercises`);
  };
  const repeatLast = () => {
    const copy = lastSession.exercises.map((e) => ({ ...e, _id: undefined, _key: uid(), notes: "", sets: e.sets.map((s) => ({ reps: s.reps, weight: s.weight, done: false })) }));
    update((d) => ({ ...d, exercises: [...d.exercises, ...copy.filter((c) => !d.exercises.some((e) => e.exerciseId === c.exerciseId))] }));
    toast.success(`Copied your ${fmtShort(lastSession.date)} session`);
  };

  const setEx = (i, fn) => update((d) => ({ ...d, exercises: d.exercises.map((e, j) => (j === i ? fn(e) : e)) }));
  const setSet = (i, s, patch) => setEx(i, (e) => ({ ...e, sets: e.sets.map((x, k) => (k === s ? { ...x, ...patch } : x)) }));
  const moveEx = (i, dir) =>
    update((d) => {
      const arr = [...d.exercises];
      const j = i + dir;
      if (j < 0 || j >= arr.length) return d;
      [arr[i], arr[j]] = [arr[j], arr[i]];
      return { ...d, exercises: arr };
    });
  const setCardio = (i, patch) => update((d) => ({ ...d, cardio: d.cardio.map((c, j) => (j === i ? { ...c, ...patch } : c)) }));

  // Tick a set: start rest timer, celebrate PRs
  const toggleDone = (i, k) => {
    const e = day.exercises[i];
    const s = e.sets[k];
    const done = !s.done;
    setSet(i, k, { done });
    if (!done) return;
    if (k < e.sets.length - 1 || i < day.exercises.length - 1) startRest();
    const pr = prs?.[e.exerciseId];
    if (s.weight > 0 && s.reps > 0 && (!pr || s.weight > pr.weight || (s.weight === pr.weight && s.reps > pr.reps)) && !prToasted.current.has(e.exerciseId)) {
      if (pr) {
        prToasted.current.add(e.exerciseId);
        toast.success(`New PR on ${e.name}!`, { description: `${s.weight} kg × ${s.reps} (previous best ${pr.weight} kg × ${pr.reps})`, icon: <Trophy size={16} className="text-amber-500" /> });
      }
    }
  };

  const volume = day.exercises.reduce((s, e) => s + e.sets.reduce((a, x) => a + (x.reps || 0) * (x.weight || 0), 0), 0);
  const setsDone = day.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0);
  const setsTotal = day.exercises.reduce((a, e) => a + e.sets.length, 0);
  const isToday = date === todayKey();

  return (
    <div className="mx-auto max-w-3xl">
      {/* Header */}
      <div className="mb-6 flex items-center gap-3">
        <Link to="/" className="rounded-xl p-2 text-zinc-500 transition hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Back to home">
          <ArrowLeft size={18} />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">{isToday ? "Today" : fmtLong(date)}</h1>
          <p className="flex items-center gap-1.5 text-xs text-zinc-400">
            {isToday && <span>{fmtLong(date)} ·</span>}
            {status === "saving" || status === "dirty" ? (
              <><Loader2 size={12} className="animate-spin" /> Saving…</>
            ) : status === "saved" ? (
              <><CloudCheck size={12} /> All changes saved</>
            ) : status === "error" ? (
              <span className="text-red-500">Not saved</span>
            ) : (
              <span>Changes save automatically</span>
            )}
          </p>
        </div>
        <div className="flex">
          <button onClick={() => nav(`/day/${addDays(date, -1)}`)} className="rounded-xl p-2 text-zinc-500 transition hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Previous day">
            <ChevronLeft size={18} />
          </button>
          <button onClick={() => nav(`/day/${addDays(date, 1)}`)} className="rounded-xl p-2 text-zinc-500 transition hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Next day">
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* Session clock */}
      {!isOff && (
        <div className="mb-5">
          <SessionClock
            compact
            clockIn={day.clockIn}
            clockOut={day.clockOut}
            onClockIn={() => {
              update((d) => ({ ...d, clockIn: new Date().toISOString(), clockOut: null }), { immediate: true });
              toast.success("Clocked in — let's go!");
            }}
            onClockOut={() => {
              update((d) => ({ ...d, clockOut: new Date().toISOString() }), { immediate: true });
              toast.success("Clocked out — great session!");
            }}
            onReset={() => update((d) => ({ ...d, clockIn: null, clockOut: null }), { immediate: true })}
          />
        </div>
      )}

      {/* Day type */}
      <Card className="p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">What are you training?</h2>
          {planned.length > 0 && !day.dayTypes.length && (
            <button className="flex items-center gap-1 text-sm font-medium text-violet-600 hover:underline dark:text-violet-400" onClick={() => update((d) => ({ ...d, dayTypes: planned }))}>
              <Sparkles size={14} /> Use plan: {planned.join(" + ")}
            </button>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {ALL_TYPES.map((t) => (
            <Pill key={t} active={day.dayTypes.includes(t)} onClick={() => toggleType(t)}>
              {t}
            </Pill>
          ))}
        </div>
        {isOff && (
          <p className="mt-4 rounded-xl bg-zinc-50 p-3 text-sm text-zinc-600 dark:bg-zinc-800/50 dark:text-zinc-300">
            {day.dayTypes.includes("Rest") ? "Rest day — recovery is where the gains happen." : "Marked as skipped — no worries, get back at it tomorrow."} You can still log weight or cardio below.
          </p>
        )}
      </Card>

      {/* Exercises */}
      {!isOff && (
        <section className="mt-8">
          <div className="mb-3 flex items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Exercises</h2>
              {setsTotal > 0 && (
                <p className="text-xs text-zinc-500">
                  {setsDone}/{setsTotal} sets done{volume > 0 && ` · ${volume.toLocaleString()} kg volume`}
                </p>
              )}
            </div>
            <Button variant="outline" size="sm" onClick={() => setPicker(true)}>
              <Plus size={14} /> Add exercise
            </Button>
          </div>

          {setsTotal > 0 && (
            <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
              <motion.div className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500" animate={{ width: `${(setsDone / setsTotal) * 100}%` }} />
            </div>
          )}

          {(templateIds.length > 0 || (lastSession && !day.exercises.length)) && (
            <div className="mb-4 grid gap-2 sm:grid-cols-2">
              {templateIds.length > 0 && (
                <button onClick={addTemplate} className="group rounded-2xl border border-dashed border-violet-300 bg-violet-50/40 p-4 text-left transition hover:bg-violet-50 dark:border-violet-500/40 dark:bg-violet-500/5 dark:hover:bg-violet-500/10">
                  <span className="flex items-center gap-2 text-sm font-medium text-violet-700 dark:text-violet-300">
                    <Sparkles size={16} /> Add default {day.dayTypes.filter((t) => !OFF_TYPES.includes(t)).join(" + ")} exercises
                  </span>
                  <span className="mt-1 block truncate text-xs text-zinc-500">{templateIds.map((id) => exerciseMap[id].name).join(" · ")}</span>
                </button>
              )}
              {lastSession && !day.exercises.length && (
                <button onClick={repeatLast} className="rounded-2xl border border-dashed border-zinc-300 p-4 text-left transition hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <Repeat2 size={16} /> Repeat last session ({fmtShort(lastSession.date)})
                  </span>
                  <span className="mt-1 block truncate text-xs text-zinc-500">{lastSession.exercises.map((e) => e.name).join(" · ")}</span>
                </button>
              )}
            </div>
          )}

          {!day.exercises.length && !templateIds.length && !lastSession && (
            <div className="rounded-2xl border border-dashed border-zinc-200 px-4 py-10 text-center text-sm text-zinc-400 dark:border-zinc-800">
              Pick what you're training above, or add exercises.
            </div>
          )}

          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {day.exercises.map((e, i) => {
                const last = lastTimes[e.exerciseId];
                const meta = exerciseMap[e.exerciseId];
                const allDone = e.sets.length > 0 && e.sets.every((s) => s.done);
                return (
                  <motion.div key={e._key} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.18 }}>
                    <Card className={cx("p-4 transition", allDone && "border-emerald-200 dark:border-emerald-500/30")}>
                      <div className="flex items-start gap-3">
                        <button onClick={() => meta && setDetail(meta)} className="shrink-0" aria-label={`Form guide for ${e.name}`}>
                          <ExerciseThumb src={meta?.gifUrl} size={56} />
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <button className="truncate text-left font-semibold hover:underline" onClick={() => meta && setDetail(meta)}>
                              {e.name}
                            </button>
                            {allDone && <Check size={16} className="shrink-0 text-emerald-500" />}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-zinc-400">
                            {e.muscleGroup && <span>{e.muscleGroup}</span>}
                            {meta && (
                              <button className="flex items-center gap-1 hover:text-violet-600" onClick={() => setDetail(meta)}>
                                <Info size={12} /> Form guide
                              </button>
                            )}
                            {last && <span>Last: {last.sets.map((s) => `${s.reps}×${s.weight}`).join(", ")} kg</span>}
                            {prs?.[e.exerciseId] && (
                              <span className="flex items-center gap-1">
                                <Trophy size={11} className="text-amber-500" /> {prs[e.exerciseId].weight} kg
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex shrink-0 text-zinc-400">
                          <button className="rounded-lg p-1.5 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800" onClick={() => moveEx(i, -1)} aria-label="Move up"><ArrowUp size={15} /></button>
                          <button className="rounded-lg p-1.5 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800" onClick={() => moveEx(i, 1)} aria-label="Move down"><ArrowDown size={15} /></button>
                          <button className="rounded-lg p-1.5 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40" onClick={() => update((d) => ({ ...d, exercises: d.exercises.filter((_, j) => j !== i) }))} aria-label="Remove exercise"><Trash2 size={15} /></button>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-[2rem_1fr_1fr_2.5rem_1.5rem] items-center gap-2 text-sm">
                        <span className="text-center text-[11px] font-medium text-zinc-400">Set</span>
                        <span className="text-center text-[11px] font-medium text-zinc-400">Reps</span>
                        <span className="text-center text-[11px] font-medium text-zinc-400">kg</span>
                        <span className="text-center text-[11px] font-medium text-zinc-400">Done</span>
                        <span />
                        {e.sets.map((s, k) => (
                          <SetRow
                            key={k}
                            n={k + 1}
                            set={s}
                            onChange={(p) => setSet(i, k, p)}
                            onToggle={() => toggleDone(i, k)}
                            onRemove={() => setEx(i, (x) => ({ ...x, sets: x.sets.filter((_, j) => j !== k) }))}
                          />
                        ))}
                      </div>
                      <div className="mt-3 flex items-center gap-2">
                        <Button variant="soft" size="sm" onClick={() => setEx(i, (x) => ({ ...x, sets: [...x.sets, { ...(x.sets.at(-1) || { reps: 10, weight: 0 }), done: false }] }))}>
                          <Plus size={13} /> Set
                        </Button>
                        <input
                          className="h-8 flex-1 rounded-lg bg-transparent px-2 text-xs text-zinc-600 outline-none transition placeholder:text-zinc-300 focus:bg-zinc-50 dark:text-zinc-300 dark:placeholder:text-zinc-600 dark:focus:bg-zinc-800"
                          placeholder="Add a note…"
                          value={e.notes}
                          onChange={(ev) => setEx(i, (x) => ({ ...x, notes: ev.target.value }))}
                        />
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </section>
      )}

      {/* Cardio */}
      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <HeartPulse size={18} className="text-rose-500" /> Cardio <span className="text-xs font-normal text-zinc-400">optional</span>
          </h2>
          <Button variant="outline" size="sm" onClick={() => update((d) => ({ ...d, cardio: [...d.cardio, { _key: uid(), type: cardioTypes[0] || "Treadmill Run", minutes: 20, notes: "" }] }))}>
            <Plus size={14} /> Cardio
          </Button>
        </div>
        <datalist id="cardio-types">
          {cardioTypes.map((t) => <option key={t} value={t} />)}
        </datalist>
        <div className="space-y-2">
          <AnimatePresence initial={false}>
            {day.cardio.map((c, i) => (
              <motion.div key={c._key} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <Card className="grid grid-cols-3 items-center gap-2 p-3 sm:grid-cols-[1.6fr_1fr_1fr_1fr_auto]">
                  <input className={cx(inputCls, "col-span-3 sm:col-span-1")} list="cardio-types" value={c.type} onChange={(e) => setCardio(i, { type: e.target.value })} aria-label="Cardio type" />
                  <LabeledNum label="min" value={c.minutes} onChange={(v) => setCardio(i, { minutes: v })} />
                  <LabeledNum label="km" value={c.distanceKm} step="0.1" onChange={(v) => setCardio(i, { distanceKm: v })} />
                  <LabeledNum label="kcal" value={c.calories} onChange={(v) => setCardio(i, { calories: v })} />
                  <button className="justify-self-end rounded-lg p-2 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40" onClick={() => update((d) => ({ ...d, cardio: d.cardio.filter((_, j) => j !== i) }))} aria-label="Remove cardio">
                    <X size={16} />
                  </button>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
          {!day.cardio.length && <p className="text-sm text-zinc-400">No cardio logged.</p>}
        </div>
      </section>

      {/* Bodyweight + notes */}
      <section className="mt-8 grid gap-3 sm:grid-cols-[13rem_1fr]">
        <Card className="p-4">
          <label className="flex items-center gap-2 text-sm font-semibold" htmlFor="bw">
            <Scale size={16} className="text-emerald-500" /> Body weight
          </label>
          <p className="text-xs text-zinc-400">Optional</p>
          <div className="mt-3 flex items-center gap-2">
            <input id="bw" type="number" inputMode="decimal" step="0.1" min="0" className={inputCls} value={day.bodyWeight} placeholder="—" onChange={(e) => update((d) => ({ ...d, bodyWeight: num(e.target.value) }))} />
            <span className="text-sm text-zinc-400">kg</span>
          </div>
        </Card>
        <Card className="p-4">
          <label className="flex items-center gap-2 text-sm font-semibold" htmlFor="notes">
            <NotebookPen size={16} className="text-sky-500" /> Notes
          </label>
          <textarea id="notes" rows={3} className={cx(textareaCls, "mt-3 resize-none")} placeholder="Energy, sleep, how it went…" value={day.notes} onChange={(e) => update((d) => ({ ...d, notes: e.target.value }))} />
        </Card>
      </section>

      <ExercisePicker
        open={picker}
        onClose={() => setPicker(false)}
        initialGroup={day.dayTypes.find((t) => MUSCLE_GROUPS.includes(t))}
        exclude={day.exercises.map((e) => e.exerciseId)}
        onPick={(ex) => {
          update((d) => ({ ...d, exercises: [...d.exercises, newEntry(ex)] }));
          setPicker(false);
          toast.success(`${ex.name} added`);
        }}
      />
      {detail && <ExerciseDetail key={detail.id} exercise={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}

function SetRow({ n, set, onChange, onToggle, onRemove }) {
  const cls = cx(
    "h-10 w-full rounded-xl border bg-transparent px-2 text-center tabular-nums outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10",
    set.done ? "border-emerald-200 bg-emerald-50/50 dark:border-emerald-500/30 dark:bg-emerald-500/5" : "border-zinc-200 dark:border-zinc-700"
  );
  return (
    <>
      <span className={cx("text-center text-xs font-semibold", set.done ? "text-emerald-600" : "text-zinc-400")}>{n}</span>
      <input type="number" inputMode="numeric" min="0" className={cls} value={set.reps} onChange={(e) => onChange({ reps: num(e.target.value) })} aria-label={`Set ${n} reps`} />
      <input type="number" inputMode="decimal" min="0" step="0.5" className={cls} value={set.weight} onChange={(e) => onChange({ weight: num(e.target.value) })} aria-label={`Set ${n} weight`} />
      <motion.button
        whileTap={{ scale: 0.85 }}
        onClick={onToggle}
        className={cx(
          "mx-auto flex h-9 w-9 items-center justify-center rounded-xl border-2 transition",
          set.done ? "border-emerald-500 bg-emerald-500 text-white" : "border-zinc-200 text-transparent hover:border-emerald-400 hover:text-emerald-400 dark:border-zinc-700"
        )}
        aria-label={`Mark set ${n} ${set.done ? "not done" : "done"}`}
        aria-pressed={!!set.done}
      >
        <Check size={16} strokeWidth={3} />
      </motion.button>
      <button className="text-zinc-300 transition hover:text-red-600 dark:text-zinc-600" onClick={onRemove} aria-label={`Remove set ${n}`}>
        <X size={14} />
      </button>
    </>
  );
}

function LabeledNum({ label, value, onChange, step = "1" }) {
  return (
    <label className="flex items-center gap-1.5">
      <input type="number" inputMode="decimal" min="0" step={step} className={inputCls} value={value ?? ""} onChange={(e) => onChange(num(e.target.value))} />
      <span className="text-xs text-zinc-400">{label}</span>
    </label>
  );
}
