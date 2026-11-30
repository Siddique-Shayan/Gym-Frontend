import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { ArrowRight, Clock, Dumbbell, Flame, HeartPulse, Moon, Scale, SkipForward, Target, Trophy } from "lucide-react";
import { api } from "../lib/api";
import { useStore } from "../lib/storeContext";
import { patchDay } from "../lib/dayApi";
import { addDays, fmtLong, fmtShort, fromKey, monthGrid, todayKey, WEEKDAYS } from "../lib/date";
import { cx, fmtDuration } from "../lib/cx";
import { Button, Card, ErrorNote, Skeleton, Stat, TypeChip } from "../components/ui";
import MiniCalendar from "../components/MiniCalendar";
import { dayStatus } from "../lib/dayStatus";
import SessionClock from "../components/SessionClock";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

// Replace the days in [from, to] with a fresh server list
function mergeRange(prev, from, to, list) {
  const next = { ...prev };
  for (let k = from; k <= to; k = addDays(k, 1)) delete next[k];
  for (const d of list) next[d.date] = d;
  return next;
}

// Monday of the week containing `k`
const weekStart = (k) => addDays(k, -((fromKey(k).getDay() + 6) % 7));

export default function Dashboard() {
  const { user, plan, exerciseMap } = useStore();
  const nav = useNavigate();
  const today = todayKey();
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [days, setDays] = useState({});
  const [selected, setSelected] = useState(today);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const grid = useMemo(() => monthGrid(ym.y, ym.m), [ym]);
  const wk0 = weekStart(today);

  useEffect(() => {
    const [from, to] = [grid[0], grid[41]];
    api(`/days?from=${from}&to=${to}`)
      .then((list) => setDays((p) => mergeRange(p, from, to, list)))
      .catch((e) => setError(e.message));
  }, [grid]);

  useEffect(() => {
    const to = addDays(wk0, 6);
    api(`/days?from=${wk0}&to=${to}`)
      .then((list) => setDays((p) => mergeRange(p, wk0, to, list)))
      .catch(() => {});
    api(`/days/stats?today=${today}`).then(setStats).catch(() => {});
  }, [wk0, today]);

  const todayLog = days[today];
  const plannedFor = useCallback((k) => plan?.weekly?.[fromKey(k).getDay()] || [], [plan]);
  const todayTypes = todayLog?.dayTypes?.length ? todayLog.dayTypes : plannedFor(today);

  // Clock in/out on today's log
  const clock = async (patch, msg) => {
    setBusy(true);
    try {
      const d = await patchDay(today, patch);
      setDays((p) => ({ ...p, [today]: d || undefined }));
      toast.success(msg);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const weekDone = Array.from({ length: 7 }, (_, i) => addDays(wk0, i)).filter((k) => dayStatus(days[k]) === "workout").length;
  const goal = user?.weeklyGoal || 4;
  const prs = stats ? Object.entries(stats.prs).sort((a, b) => b[1].date.localeCompare(a[1].date)).slice(0, 5) : null;
  const sel = days[selected];

  return (
    <div>
      <div className="mb-6">
        <p className="text-sm text-zinc-500">{fmtLong(today)}</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {greeting()}, {(user?.name || user?.userName || "").split(" ")[0]}
        </h1>
      </div>
      <ErrorNote error={error} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left column */}
        <div className="min-w-0 space-y-6">
          <SessionClock
            clockIn={todayLog?.clockIn}
            clockOut={todayLog?.clockOut}
            busy={busy}
            onClockIn={() => clock({ clockIn: new Date().toISOString(), clockOut: null, dayTypes: todayLog?.dayTypes?.length ? todayLog.dayTypes : plannedFor(today).filter((t) => t !== "Rest") }, "Clocked in — have a great session!")}
            onClockOut={() => clock({ clockOut: new Date().toISOString() }, "Clocked out — nice work!")}
          />

          {/* Today */}
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">{todayLog?.dayTypes?.length ? "Today" : "Planned for today"}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {todayTypes.length ? todayTypes.map((t) => <TypeChip key={t} type={t} className="px-2 py-1 text-xs" />) : <span className="text-sm text-zinc-500">Nothing planned</span>}
                </div>
                {todayLog?.exercises?.length > 0 && (
                  <p className="mt-2 text-sm text-zinc-500">
                    {todayLog.exercises.length} exercises · {todayLog.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0)} sets done
                  </p>
                )}
              </div>
              <Button variant="accent" onClick={() => nav(`/day/${today}`)}>
                {todayLog ? "Continue workout" : "Start logging"} <ArrowRight size={16} />
              </Button>
            </div>
            {!todayLog && (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                <Button variant="outline" size="sm" onClick={() => clock({ dayTypes: ["Rest"] }, "Rest day logged")}>
                  <Moon size={14} /> Mark rest day
                </Button>
                <Button variant="outline" size="sm" onClick={() => clock({ dayTypes: ["Skipped"] }, "Marked as skipped")}>
                  <SkipForward size={14} /> Skip today
                </Button>
              </div>
            )}
          </Card>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {stats ? (
              <>
                <Stat icon={Flame} tone="orange" label="Day streak" value={stats.streak} />
                <Stat icon={Target} tone="violet" label="This week" value={`${weekDone}/${goal}`} hint={weekDone >= goal ? "goal hit" : null} />
                <Stat icon={Dumbbell} tone="emerald" label="Workouts" value={stats.totalWorkouts} />
                <Stat icon={Clock} tone="sky" label="Avg session" value={stats.avgSessionMin ? fmtDuration(stats.avgSessionMin * 60000) : "—"} />
              </>
            ) : (
              Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[74px]" />)
            )}
          </div>

          {/* Week strip */}
          <Card className="p-5">
            <h2 className="mb-3 text-sm font-semibold">This week</h2>
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: 7 }, (_, i) => addDays(wk0, i)).map((k) => {
                const st = dayStatus(days[k]);
                const types = days[k]?.dayTypes?.length ? days[k].dayTypes : plannedFor(k);
                return (
                  <Link
                    key={k}
                    to={`/day/${k}`}
                    className={cx(
                      "flex flex-col items-center gap-1 rounded-xl border p-2 text-center transition hover:-translate-y-0.5 hover:shadow-sm",
                      k === today ? "border-violet-300 bg-violet-50/50 dark:border-violet-500/40 dark:bg-violet-500/5" : "border-zinc-100 dark:border-zinc-800"
                    )}
                  >
                    <span className="text-[10px] font-medium uppercase text-zinc-400">{WEEKDAYS[fromKey(k).getDay()]}</span>
                    <span
                      className={cx(
                        "flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold",
                        st === "workout" ? "bg-violet-600 text-white" : st === "rest" ? "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300" : st === "skipped" ? "bg-zinc-100 text-zinc-400 line-through dark:bg-zinc-800" : "text-zinc-500"
                      )}
                    >
                      {fromKey(k).getDate()}
                    </span>
                    <span className={cx("w-full truncate text-[10px]", st ? "text-zinc-600 dark:text-zinc-300" : "text-zinc-400")}>{types.join(" · ") || "—"}</span>
                  </Link>
                );
              })}
            </div>
          </Card>

          {/* PRs */}
          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Trophy size={16} className="text-amber-500" /> Recent personal records
            </h2>
            {!prs ? (
              <Skeleton className="h-20" />
            ) : prs.length ? (
              <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {prs.map(([id, p]) => (
                  <li key={id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="min-w-0 truncate">{exerciseMap[id]?.name || p.name}</span>
                    <span className="shrink-0 tabular-nums text-zinc-500">
                      <b className="font-semibold text-zinc-900 dark:text-white">{p.weight} kg</b> × {p.reps} · {fmtShort(p.date)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-zinc-500">Log sets with weight to start tracking PRs.</p>
            )}
          </Card>
        </div>

        {/* Right column: compact calendar + selected day */}
        <div className="space-y-4 lg:sticky lg:top-10 lg:self-start">
          <MiniCalendar ym={ym} onMonth={setYm} days={days} selected={selected} onSelect={setSelected} plannedFor={(k) => plannedFor(k).length > 0} />
          <AnimatePresence mode="wait">
            <motion.div key={selected} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }}>
              <Card className="p-4">
                <p className="text-sm font-semibold">{fmtLong(selected)}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {(sel?.dayTypes?.length ? sel.dayTypes : []).map((t) => <TypeChip key={t} type={t} />)}
                  {!sel?.dayTypes?.length && plannedFor(selected).map((t) => <TypeChip key={t} type={t} faded />)}
                </div>
                {sel ? (
                  <div className="mt-3 space-y-1.5 text-sm text-zinc-600 dark:text-zinc-300">
                    {sel.exercises.slice(0, 6).map((e) => (
                      <div key={e._id || e.exerciseId} className="flex justify-between gap-2">
                        <span className="truncate">{e.name}</span>
                        <span className="shrink-0 text-xs tabular-nums text-zinc-400">{e.sets.length} sets</span>
                      </div>
                    ))}
                    {sel.exercises.length > 6 && <p className="text-xs text-zinc-400">+{sel.exercises.length - 6} more</p>}
                    <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-xs text-zinc-500">
                      {sel.cardio.length > 0 && (
                        <span className="flex items-center gap-1">
                          <HeartPulse size={12} /> {sel.cardio.reduce((a, c) => a + (c.minutes || 0), 0)} min cardio
                        </span>
                      )}
                      {sel.bodyWeight && (
                        <span className="flex items-center gap-1">
                          <Scale size={12} /> {sel.bodyWeight} kg
                        </span>
                      )}
                      {sel.clockIn && sel.clockOut && (
                        <span className="flex items-center gap-1">
                          <Clock size={12} /> {fmtDuration(new Date(sel.clockOut) - new Date(sel.clockIn))}
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-zinc-400">Nothing logged.</p>
                )}
                <Button variant={sel ? "outline" : "soft"} size="sm" className="mt-4 w-full" onClick={() => nav(`/day/${selected}`)}>
                  {sel ? "Open day" : "Log this day"} <ArrowRight size={14} />
                </Button>
              </Card>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
