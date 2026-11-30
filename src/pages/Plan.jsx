import { useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { ArrowUp, Plus, Save, Sparkles, X } from "lucide-react";
import { useStore } from "../lib/storeContext";
import { ALL_TYPES, OFF_TYPES, WORKOUT_TYPES, MUSCLE_GROUPS } from "../lib/constants";
import { WEEKDAYS, WEEK_ORDER } from "../lib/date";
import { cx } from "../lib/cx";
import { Button, Card, ExerciseThumb, PageHeader, Spinner } from "../components/ui";
import ExercisePicker from "../components/ExercisePicker";

const PRESETS = {
  "Bro split": [["Rest"], ["Chest"], ["Back"], ["Shoulders"], ["Legs"], ["Biceps", "Triceps"], ["Core", "Cardio"]],
  "Push / Pull / Legs": [["Rest"], ["Push"], ["Pull"], ["Legs"], ["Push"], ["Pull"], ["Legs"]],
  "Classic pairs": [["Rest"], ["Chest", "Triceps"], ["Back", "Biceps"], ["Legs"], ["Shoulders", "Core"], ["Chest", "Back"], ["Legs", "Core"]],
  "Full body 3×": [["Rest"], ["Full Body"], ["Cardio"], ["Full Body"], ["Rest"], ["Full Body"], ["Cardio"]],
};

export default function Plan() {
  const { plan } = useStore();
  return plan ? <PlanEditor plan={plan} /> : <Spinner />;
}

function PlanEditor({ plan }) {
  const { savePlan, exerciseMap } = useStore();
  const [weekly, setWeekly] = useState(plan.weekly);
  const [templates, setTemplates] = useState(plan.templates);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pickFor, setPickFor] = useState(null);
  const [tplType, setTplType] = useState("Chest");
  const todayDow = new Date().getDay();

  const toggle = (dow, t) => {
    setDirty(true);
    setWeekly((w) =>
      w.map((types, i) => {
        if (i !== dow) return types;
        let next = types.includes(t) ? types.filter((x) => x !== t) : [...types, t];
        if (OFF_TYPES.includes(t) && next.includes(t)) next = [t];
        else if (!OFF_TYPES.includes(t)) next = next.filter((x) => !OFF_TYPES.includes(x));
        return next;
      })
    );
  };

  const setTpl = (type, ids) => {
    setDirty(true);
    setTemplates((t) => ({ ...t, [type]: ids }));
  };

  const save = async () => {
    setSaving(true);
    try {
      await savePlan({ weekly, templates });
      setDirty(false);
      toast.success("Plan saved");
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const tpl = templates?.[tplType] || [];

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Weekly plan" subtitle="Shows on your calendar and pre-fills each day.">
        <Button variant={dirty ? "accent" : "outline"} onClick={save} disabled={!dirty || saving}>
          <Save size={16} /> {saving ? "Saving…" : dirty ? "Save plan" : "Saved"}
        </Button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        <Sparkles size={14} className="text-violet-500" />
        <span className="mr-1 text-xs text-zinc-500">Presets</span>
        {Object.entries(PRESETS).map(([name, w]) => (
          <button
            key={name}
            onClick={() => {
              setWeekly(w);
              setDirty(true);
              toast(`Applied "${name}" — remember to save`);
            }}
            className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-medium text-zinc-600 transition hover:border-violet-300 hover:text-violet-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
          >
            {name}
          </button>
        ))}
      </div>

      <Card className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {WEEK_ORDER.map((dow) => (
          <div key={dow} className={cx("flex flex-col gap-2 p-4 sm:flex-row sm:items-center", dow === todayDow && "bg-violet-50/40 dark:bg-violet-500/5")}>
            <span className="flex w-16 shrink-0 items-center gap-2 text-sm font-semibold">
              {WEEKDAYS[dow]}
              {dow === todayDow && <span className="h-1.5 w-1.5 rounded-full bg-violet-600" title="Today" />}
            </span>
            <div className="flex flex-wrap gap-1">
              {ALL_TYPES.map((t) => {
                const on = weekly[dow].includes(t);
                return (
                  <motion.button
                    key={t}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => toggle(dow, t)}
                    className={cx(
                      "rounded-full px-2.5 py-1 text-xs font-medium transition",
                      on ? "bg-zinc-900 text-white shadow-sm dark:bg-white dark:text-zinc-900" : "text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                    )}
                  >
                    {t}
                  </motion.button>
                );
              })}
            </div>
          </div>
        ))}
      </Card>

      <h2 className="mt-10 text-lg font-semibold tracking-tight">Default exercises per day type</h2>
      <p className="text-sm text-zinc-500">One tap adds these when you log that day.</p>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {WORKOUT_TYPES.filter((t) => t !== "Cardio").map((t) => (
          <button
            key={t}
            onClick={() => setTplType(t)}
            className={cx("rounded-full px-3 py-1 text-xs font-medium transition", tplType === t ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900" : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300")}
          >
            {t} <span className="opacity-50">{templates?.[t]?.length || 0}</span>
          </button>
        ))}
      </div>
      <Card className="mt-3 p-3">
        <ol className="space-y-1">
          {tpl.map((id, i) => (
            <motion.li layout key={id} className="flex items-center gap-3 rounded-xl p-2 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
              <span className="w-5 text-center text-xs tabular-nums text-zinc-400">{i + 1}</span>
              <ExerciseThumb src={exerciseMap[id]?.gifUrl} size={36} />
              <span className="min-w-0 flex-1 truncate">{exerciseMap[id]?.name || <span className="text-zinc-400">(removed exercise)</span>}</span>
              <button className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800" onClick={() => i > 0 && setTpl(tplType, tpl.map((x, j) => (j === i - 1 ? tpl[i] : j === i ? tpl[i - 1] : x)))} aria-label="Move up">
                <ArrowUp size={14} />
              </button>
              <button className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40" onClick={() => setTpl(tplType, tpl.filter((x) => x !== id))} aria-label="Remove">
                <X size={14} />
              </button>
            </motion.li>
          ))}
          {!tpl.length && <li className="py-4 text-center text-sm text-zinc-400">No default exercises.</li>}
        </ol>
        <Button variant="soft" className="mt-2 w-full" onClick={() => setPickFor(tplType)}>
          <Plus size={16} /> Add exercise
        </Button>
      </Card>

      {pickFor && (
        <ExercisePicker
          open
          onClose={() => setPickFor(null)}
          initialGroup={MUSCLE_GROUPS.includes(pickFor) ? pickFor : undefined}
          exclude={tpl}
          onPick={(ex) => {
            setTpl(pickFor, [...tpl, ex.id]);
            setPickFor(null);
          }}
        />
      )}
    </div>
  );
}
