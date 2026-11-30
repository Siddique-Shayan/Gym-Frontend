import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { useStore } from "../lib/storeContext";
import { MUSCLE_GROUPS } from "../lib/constants";
import { cx, inputCls } from "../lib/cx";
import { ExerciseThumb, Modal } from "./ui";

export default function ExercisePicker({ open, onClose, onPick, initialGroup, exclude = [] }) {
  const { exercises } = useStore();
  const [q, setQ] = useState("");
  const [group, setGroup] = useState(initialGroup && MUSCLE_GROUPS.includes(initialGroup) ? initialGroup : "All");

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return exercises.filter((e) => (group === "All" || e.muscleGroup === group) && (!s || e.name.toLowerCase().includes(s)) && !exclude.includes(e.id));
  }, [exercises, q, group, exclude]);

  return (
    <Modal open={open} onClose={onClose} title="Add exercise">
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
        <input autoFocus className={cx(inputCls, "pl-9")} placeholder="Search exercises…" value={q} onChange={(e) => setQ(e.target.value)} />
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
      <ul className="mt-3 space-y-1">
        {list.map((e) => (
          <li key={e.id}>
            <button className="group flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-zinc-50 dark:hover:bg-zinc-800/60" onClick={() => onPick(e)}>
              <ExerciseThumb src={e.gifUrl} size={44} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{e.name}</span>
                <span className="block truncate text-xs text-zinc-400">
                  {e.muscleGroup}
                  {e.equipment && ` · ${e.equipment}`}
                </span>
              </span>
              <Plus size={16} className="shrink-0 text-zinc-300 transition group-hover:text-violet-600" />
            </button>
          </li>
        ))}
        {!list.length && <li className="py-8 text-center text-sm text-zinc-400">No exercises found. Add your own in Exercises.</li>}
      </ul>
    </Modal>
  );
}
