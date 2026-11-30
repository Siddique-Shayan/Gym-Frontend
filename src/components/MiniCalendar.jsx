import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { WEEKDAYS, WEEK_ORDER, fromKey, monthGrid, todayKey } from "../lib/date";
import { cx } from "../lib/cx";
import { Card } from "./ui";

import { dayStatus, STATUS_DOT as DOT, STATUS_LEGEND as LEGEND } from "../lib/dayStatus";

// Compact month calendar. `days` = { "YYYY-MM-DD": dayLog }, onMonthChange gives the visible grid range.
export default function MiniCalendar({ ym, onMonth, days, selected, onSelect, plannedFor }) {
  const grid = useMemo(() => monthGrid(ym.y, ym.m), [ym]);
  const today = todayKey();
  const [dir, setDir] = useState(0);
  const label = new Date(ym.y, ym.m, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });

  const shift = (n) => {
    setDir(n);
    onMonth(({ y, m }) => ({ y: m + n < 0 ? y - 1 : m + n > 11 ? y + 1 : y, m: (m + n + 12) % 12 }));
  };

  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">{label}</h2>
        <div className="flex items-center gap-1">
          <button onClick={() => shift(-1)} className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Previous month">
            <ChevronLeft size={18} />
          </button>
          <button
            onClick={() => {
              const n = new Date();
              onMonth({ y: n.getFullYear(), m: n.getMonth() });
              onSelect(today);
            }}
            className="rounded-lg px-2 py-1 text-xs font-medium text-zinc-500 transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            Today
          </button>
          <button onClick={() => shift(1)} className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Next month">
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center text-[11px] font-medium text-zinc-400">
        {WEEK_ORDER.map((i) => (
          <div key={i} className="py-1">{WEEKDAYS[i].slice(0, 2)}</div>
        ))}
      </div>
      <div className="relative overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={`${ym.y}-${ym.m}`}
            custom={dir}
            initial={{ x: dir * 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: dir * -40, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-7 gap-y-1"
          >
            {grid.map((k) => {
              const date = fromKey(k);
              const outside = date.getMonth() !== ym.m;
              const st = dayStatus(days[k]);
              const planned = !st && k > today && plannedFor?.(k);
              const isSel = k === selected;
              return (
                <button
                  key={k}
                  onClick={() => onSelect(k)}
                  className={cx(
                    "relative mx-auto flex h-10 w-10 flex-col items-center justify-center rounded-xl text-sm tabular-nums transition",
                    isSel ? "bg-zinc-900 font-semibold text-white shadow-md dark:bg-white dark:text-zinc-900" : "hover:bg-zinc-100 dark:hover:bg-zinc-800",
                    !isSel && k === today && "font-semibold text-violet-600 ring-1 ring-violet-300 dark:text-violet-400 dark:ring-violet-500/50",
                    !isSel && outside && "text-zinc-300 dark:text-zinc-600"
                  )}
                  aria-label={`${date.toDateString()}${st ? `, ${st}` : ""}`}
                >
                  {date.getDate()}
                  <span
                    className={cx(
                      "absolute bottom-1 h-1 w-1 rounded-full",
                      st ? DOT[st] : planned ? "bg-zinc-300 dark:bg-zinc-600" : "bg-transparent",
                      isSel && st && "bg-white dark:bg-zinc-900"
                    )}
                  />
                </button>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-zinc-100 pt-3 text-[11px] text-zinc-500 dark:border-zinc-800">
        {LEGEND.map(([k, l]) => (
          <span key={k} className="flex items-center gap-1.5">
            <span className={cx("h-1.5 w-1.5 rounded-full", DOT[k])} />
            {l}
          </span>
        ))}
      </div>
    </Card>
  );
}
