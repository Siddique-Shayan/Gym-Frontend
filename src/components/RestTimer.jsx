import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus, Timer, X } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "../lib/storeContext";
import { useNow } from "../lib/useNow";

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.15, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.2);
    });
  } catch {
    /* audio not available */
  }
}

// Floating rest countdown, started when a set is ticked off
export default function RestTimer() {
  const { rest, setRest } = useStore();
  const now = useNow(!!rest, 250);
  const left = rest ? Math.max(0, rest.endsAt - now) : 0;
  const fired = useRef(null);

  useEffect(() => {
    if (!rest || left > 0 || fired.current === rest.endsAt) return;
    fired.current = rest.endsAt;
    beep();
    navigator.vibrate?.([200, 100, 200]);
    toast("Rest over — next set!", { icon: <Timer size={16} /> });
    setRest(null);
  }, [rest, left, setRest]);

  const pct = rest ? left / (rest.total * 1000) : 0;
  const R = 18;
  const C = 2 * Math.PI * R;
  const secs = Math.ceil(left / 1000);

  return (
    <AnimatePresence>
      {rest && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: "spring", damping: 24, stiffness: 300 }}
          className="fixed bottom-24 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full border border-zinc-200 bg-white/95 py-2 pl-2 pr-3 shadow-xl backdrop-blur lg:bottom-6 dark:border-zinc-700 dark:bg-zinc-900/95"
          role="timer"
          aria-live="polite"
        >
          <svg width="44" height="44" viewBox="0 0 44 44" className="-rotate-90">
            <circle cx="22" cy="22" r={R} fill="none" strokeWidth="4" className="stroke-zinc-100 dark:stroke-zinc-800" />
            <circle cx="22" cy="22" r={R} fill="none" strokeWidth="4" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} className="stroke-violet-600 transition-[stroke-dashoffset] duration-200" />
          </svg>
          <div className="min-w-14">
            <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">Rest</div>
            <div className="font-semibold tabular-nums">
              {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
            </div>
          </div>
          <button onClick={() => setRest((r) => ({ ...r, endsAt: r.endsAt + 15000, total: r.total + 15 }))} className="flex items-center gap-0.5 rounded-full bg-zinc-100 px-2.5 py-1.5 text-xs font-medium hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700">
            <Plus size={12} />15s
          </button>
          <button onClick={() => setRest(null)} className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800" aria-label="Skip rest">
            <X size={16} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
