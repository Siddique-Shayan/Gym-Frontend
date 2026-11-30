import { AnimatePresence, motion } from "motion/react";
import { Clock, LogIn, LogOut, RotateCcw } from "lucide-react";
import { useNow } from "../lib/useNow";
import { fmtClock, fmtDuration, cx } from "../lib/cx";
import { Button } from "./ui";

const time = (d) => new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

// Gym session clock-in / clock-out. Presentational: parent persists the timestamps.
export default function SessionClock({ clockIn, clockOut, onClockIn, onClockOut, onReset, busy, compact }) {
  const running = !!clockIn && !clockOut;
  const now = useNow(running);
  const elapsed = clockIn ? (clockOut ? new Date(clockOut) : now) - new Date(clockIn) : 0;

  return (
    <div
      className={cx(
        "relative overflow-hidden rounded-2xl p-5 text-white",
        running ? "bg-gradient-to-br from-violet-600 via-fuchsia-600 to-rose-500" : "bg-gradient-to-br from-zinc-900 to-zinc-800 dark:from-zinc-800 dark:to-zinc-900"
      )}
    >
      {running && <span className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 animate-pulse rounded-full bg-white/10 blur-2xl" />}
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-white/70">
            <Clock size={14} />
            {running ? "Session in progress" : clockOut ? "Session complete" : "Gym session"}
            {running && <span className="h-2 w-2 animate-ping rounded-full bg-emerald-300" />}
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={running ? "run" : clockOut ? "done" : "idle"}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className={cx("mt-1 font-semibold tabular-nums tracking-tight", compact ? "text-2xl" : "text-4xl")}
            >
              {running ? fmtClock(elapsed) : clockOut ? fmtDuration(elapsed) : "Not started"}
            </motion.div>
          </AnimatePresence>
          {clockIn && (
            <div className="mt-1 text-xs text-white/70">
              In {time(clockIn)}
              {clockOut && ` · Out ${time(clockOut)}`}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          {!clockIn && (
            <Button onClick={onClockIn} disabled={busy} className="bg-white text-zinc-900 hover:bg-zinc-100" size={compact ? "md" : "lg"}>
              <LogIn size={18} /> Clock in
            </Button>
          )}
          {running && (
            <Button onClick={onClockOut} disabled={busy} className="bg-white text-zinc-900 hover:bg-zinc-100" size={compact ? "md" : "lg"}>
              <LogOut size={18} /> Clock out
            </Button>
          )}
          {clockIn && onReset && (
            <button onClick={onReset} disabled={busy} className="rounded-lg p-2 text-white/60 transition hover:bg-white/10 hover:text-white" title="Reset session" aria-label="Reset session">
              <RotateCcw size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
