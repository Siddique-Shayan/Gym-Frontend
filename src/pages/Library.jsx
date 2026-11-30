import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { Check, Globe, Plus, Search } from "lucide-react";
import { api } from "../lib/api";
import { useStore } from "../lib/storeContext";
import { MUSCLE_GROUPS } from "../lib/constants";
import { cx, inputCls, textareaCls } from "../lib/cx";
import { Button, Card, ErrorNote, ExerciseThumb, Modal, PageHeader, Segmented, Skeleton } from "../components/ui";
import ExerciseDetail from "../components/ExerciseDetail";

// Map ExerciseDB body parts / targets to our muscle groups
function guessGroup(d) {
  const s = [...(d.bodyParts || []), ...(d.targetMuscles || [])].join(" ").toLowerCase();
  if (/pector|chest/.test(s)) return "Chest";
  if (/lat|back|trap|rhomb/.test(s)) return "Back";
  if (/delt|shoulder/.test(s)) return "Shoulders";
  if (/bicep|brachialis/.test(s)) return "Biceps";
  if (/tricep/.test(s)) return "Triceps";
  if (/quad|glute|hamstring|calf|calves|leg|adductor|abductor/.test(s)) return "Legs";
  return "Core";
}
const titleCase = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());

function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="relative flex-1">
      <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
      <input className={cx(inputCls, "pl-9")} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export default function Library() {
  const { exercises, reloadExercises } = useStore();
  const [tab, setTab] = useState("mine");
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("All");
  const [detail, setDetail] = useState(null);
  const [adding, setAdding] = useState(false);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return exercises.filter((e) => (group === "All" || e.muscleGroup === group) && (!s || e.name.toLowerCase().includes(s)));
  }, [exercises, q, group]);

  const grouped = useMemo(() => {
    const m = {};
    for (const e of list) (m[e.muscleGroup] ||= []).push(e);
    return m;
  }, [list]);

  const remove = async (ex) => {
    try {
      await api(`/exercises/${ex.id}`, { method: "DELETE" });
      setDetail(null);
      reloadExercises();
      toast.success(`${ex.name} deleted`);
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <PageHeader title="Exercises" subtitle={`${exercises.length} in your library · form guides & demos`}>
        <Segmented value={tab} onChange={setTab} options={[["mine", "My library"], ["edb", "Discover"]]} />
      </PageHeader>

      {tab === "mine" ? (
        <>
          <div className="flex gap-2">
            <SearchBox value={q} onChange={setQ} placeholder="Search your exercises…" />
            <Button onClick={() => setAdding(true)}>
              <Plus size={16} /> <span className="hidden sm:inline">Custom</span>
            </Button>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {["All", ...MUSCLE_GROUPS].map((g) => (
              <button
                key={g}
                onClick={() => setGroup(g)}
                className={cx("rounded-full px-3 py-1 text-xs font-medium transition", group === g ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300")}
              >
                {g}
              </button>
            ))}
          </div>
          {!exercises.length && (
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-20" />)}
            </div>
          )}
          <div className="mt-6 space-y-8">
            {Object.entries(grouped).map(([g, items]) => (
              <section key={g}>
                <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  {g} <span className="text-zinc-300">· {items.length}</span>
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((e, i) => (
                    <motion.button
                      key={e.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(i * 0.02, 0.2) }}
                      whileHover={{ y: -2 }}
                      onClick={() => setDetail(e)}
                      className="flex items-center gap-3 rounded-2xl border border-zinc-200/80 bg-white p-3 text-left shadow-sm transition hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      <ExerciseThumb src={e.gifUrl} size={56} />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">{e.name}</div>
                        <div className="truncate text-xs text-zinc-400">
                          {e.equipment || e.muscleGroup}
                          {!e.builtIn && " · custom"}
                        </div>
                      </div>
                    </motion.button>
                  ))}
                </div>
              </section>
            ))}
            {exercises.length > 0 && !list.length && <p className="py-10 text-center text-sm text-zinc-400">Nothing matches.</p>}
          </div>
        </>
      ) : (
        <EdbBrowser onSaved={reloadExercises} />
      )}

      {detail && <ExerciseDetail key={detail.id} exercise={detail} onClose={() => setDetail(null)} onDelete={() => remove(detail)} />}
      <AddCustom
        open={adding}
        onClose={() => setAdding(false)}
        onSaved={(name) => {
          setAdding(false);
          reloadExercises();
          toast.success(`${name} added to your library`);
        }}
      />
    </div>
  );
}

const QUICK = ["cable fly", "hack squat", "arnold press", "face pull", "kettlebell swing", "lunge", "chin-up", "crunch"];

function EdbBrowser({ onSaved }) {
  const { exercises } = useStore();
  const [q, setQ] = useState("");
  const [results, setResults] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);
  const savedIds = new Set(exercises.filter((e) => e.edbId).map((e) => e.edbId));

  const search = async (term) => {
    if (!term.trim()) return;
    setBusy(true);
    setError("");
    try {
      setResults(await api(`/exercisedb/search?q=${encodeURIComponent(term)}&limit=30`));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const view = async (r) => {
    setOpen({ ...r, loading: true });
    try {
      setOpen(await api(`/exercisedb/${r.exerciseId}`));
    } catch (err) {
      setOpen({ ...r, error: err.message });
    }
  };

  const save = async (d) => {
    try {
      await api("/exercises", {
        method: "POST",
        body: {
          name: titleCase(d.name),
          muscleGroup: guessGroup(d),
          equipment: (d.equipments || []).join(", "),
          primaryMuscles: [...(d.targetMuscles || []), ...(d.secondaryMuscles || [])],
          execution: d.instructions || [],
          gifUrl: d.gifUrl,
          edbId: d.exerciseId,
        },
      });
      onSaved();
      toast.success(`${titleCase(d.name)} saved to your library`);
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          search(q);
        }}
        className="flex gap-2"
      >
        <SearchBox value={q} onChange={setQ} placeholder="Search 1,500 exercises with animated demos…" />
        <Button disabled={busy}>{busy ? "Searching…" : "Search"}</Button>
      </form>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <Globe size={14} className="text-zinc-400" />
        {QUICK.map((t) => (
          <button
            key={t}
            onClick={() => {
              setQ(t);
              search(t);
            }}
            className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs text-zinc-600 transition hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"
          >
            {t}
          </button>
        ))}
      </div>
      <div className="mt-3">
        <ErrorNote error={error} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {busy && Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="aspect-[4/5]" />)}
        {!busy &&
          results?.map((r, i) => (
            <motion.button
              key={r.exerciseId}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: Math.min(i * 0.03, 0.3) }}
              whileHover={{ y: -3 }}
              onClick={() => view(r)}
              className="relative overflow-hidden rounded-2xl border border-zinc-200/80 bg-white text-left shadow-sm transition hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
            >
              <img src={r.gifUrl} alt="" loading="lazy" className="aspect-square w-full bg-white object-contain" />
              {savedIds.has(r.exerciseId) && (
                <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white">
                  <Check size={14} />
                </span>
              )}
              <div className="p-2.5 text-xs font-medium capitalize">{r.name}</div>
            </motion.button>
          ))}
      </div>
      {!busy && results && !results.length && <p className="py-10 text-center text-sm text-zinc-400">No results. Try a simpler term.</p>}
      {!results && !busy && (
        <Card className="mt-2 p-8 text-center text-sm text-zinc-500">Search the free ExerciseDB catalog, preview the animated demo and steps, then save it to log it in your workouts.</Card>
      )}

      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.name ? titleCase(open.name) : ""} wide>
        {open && (
          <div>
            <img src={open.gifUrl} alt="" className="mx-auto h-64 w-64 rounded-2xl border border-zinc-100 bg-white object-contain dark:border-zinc-800" />
            {open.loading && <Skeleton className="mt-4 h-24" />}
            <ErrorNote error={open.error} />
            {open.targetMuscles && (
              <>
                <div className="mt-5 flex flex-wrap gap-1.5 text-xs capitalize">
                  {open.targetMuscles.map((m) => (
                    <span key={m} className="rounded-lg bg-violet-50 px-2 py-1 font-medium text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">{m}</span>
                  ))}
                  {open.secondaryMuscles?.map((m) => (
                    <span key={m} className="rounded-lg bg-zinc-100 px-2 py-1 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">{m}</span>
                  ))}
                  {open.equipments?.map((m) => (
                    <span key={m} className="rounded-lg border border-zinc-200 px-2 py-1 text-zinc-500 dark:border-zinc-700">{m}</span>
                  ))}
                </div>
                <ol className="mt-5 space-y-2 text-sm">
                  {open.instructions?.map((s, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-100 text-[11px] font-semibold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">{i + 1}</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ol>
                <div className="mt-6 flex items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                  <span className="text-xs text-zinc-400">Saves under {guessGroup(open)}</span>
                  <Button variant="accent" onClick={() => save(open)} disabled={savedIds.has(open.exerciseId)}>
                    {savedIds.has(open.exerciseId) ? (
                      <><Check size={16} /> In your library</>
                    ) : (
                      <><Plus size={16} /> Save to library</>
                    )}
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

function AddCustom({ open, onClose, onSaved }) {
  const [f, setF] = useState({ name: "", muscleGroup: "Chest", equipment: "", cues: "", execution: "", defaultSets: 3, defaultReps: "8-12" });
  const [error, setError] = useState("");
  const lines = (s) => s.split("\n").map((x) => x.trim()).filter(Boolean);
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api("/exercises", { method: "POST", body: { ...f, cues: lines(f.cues), execution: lines(f.execution), defaultSets: Number(f.defaultSets) || 3 } });
      onSaved(f.name);
      setF({ ...f, name: "", equipment: "", cues: "", execution: "" });
    } catch (err) {
      setError(err.message);
    }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal open={open} onClose={onClose} title="Custom exercise">
      <form onSubmit={submit} className="space-y-3">
        <input className={inputCls} placeholder="Name" value={f.name} onChange={set("name")} required />
        <div className="grid grid-cols-2 gap-2">
          <select className={inputCls} value={f.muscleGroup} onChange={set("muscleGroup")}>
            {MUSCLE_GROUPS.map((g) => <option key={g}>{g}</option>)}
          </select>
          <input className={inputCls} placeholder="Equipment" value={f.equipment} onChange={set("equipment")} />
          <input className={inputCls} type="number" min="1" placeholder="Default sets" value={f.defaultSets} onChange={set("defaultSets")} />
          <input className={inputCls} placeholder="Default reps (e.g. 8-12)" value={f.defaultReps} onChange={set("defaultReps")} />
        </div>
        <textarea className={textareaCls} rows={3} placeholder="How to do it (one step per line)" value={f.execution} onChange={set("execution")} />
        <textarea className={textareaCls} rows={3} placeholder="Form cues (one per line)" value={f.cues} onChange={set("cues")} />
        <ErrorNote error={error} />
        <Button className="w-full">Save exercise</Button>
      </form>
    </Modal>
  );
}
