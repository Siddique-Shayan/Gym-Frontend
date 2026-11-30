import { useMemo, useRef, useState } from "react";
import { fromKey, fmtShort } from "../lib/date";

// Single-series line chart: 2px line, 8px markers, recessive grid, crosshair + tooltip on hover.
const W = 640, H = 240, PAD = { l: 40, r: 16, t: 16, b: 28 };

export default function WeightChart({ data, goal }) {
  const ref = useRef(null);
  const [hover, setHover] = useState(null);

  const { pts, yTicks, xTicks, goalY } = useMemo(() => {
    if (!data.length) return { pts: [], yTicks: [], xTicks: [], goalY: null };
    const ts = data.map((d) => fromKey(d.date).getTime());
    const ws = data.map((d) => d.weight).concat(goal ? [goal] : []);
    let lo = Math.min(...ws), hi = Math.max(...ws);
    const padY = Math.max(1, (hi - lo) * 0.15);
    lo = Math.floor(lo - padY);
    hi = Math.ceil(hi + padY);
    const t0 = ts[0], t1 = ts[ts.length - 1] === t0 ? t0 + 86400000 : ts[ts.length - 1];
    const x = (t) => PAD.l + ((t - t0) / (t1 - t0)) * (W - PAD.l - PAD.r);
    const y = (w) => PAD.t + (1 - (w - lo) / (hi - lo)) * (H - PAD.t - PAD.b);
    const step = Math.max(1, Math.ceil((hi - lo) / 4));
    const yTicks = [];
    for (let v = lo; v <= hi; v += step) yTicks.push({ v, y: y(v) });
    const n = Math.min(5, data.length);
    const xTicks = Array.from({ length: n }, (_, i) => data[Math.round((i * (data.length - 1)) / Math.max(1, n - 1))]).map((d) => ({
      label: fmtShort(d.date),
      x: x(fromKey(d.date).getTime()),
    }));
    return { pts: data.map((d, i) => ({ ...d, x: x(ts[i]), y: y(d.weight) })), yTicks, xTicks, goalY: goal ? y(goal) : null };
  }, [data, goal]);

  if (!pts.length) return <p className="py-12 text-center text-sm text-zinc-400">No weight entries yet.</p>;

  const onMove = (e) => {
    const rect = ref.current.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * W;
    let best = pts[0];
    for (const p of pts) if (Math.abs(p.x - mx) < Math.abs(best.x - mx)) best = p;
    setHover(best);
  };

  const path = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join("");

  return (
    <div className="relative">
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="w-full touch-none select-none" onPointerMove={onMove} onPointerLeave={() => setHover(null)} role="img" aria-label="Bodyweight over time">
        {yTicks.map((t) => (
          <g key={t.v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={t.y} y2={t.y} className="stroke-zinc-100 dark:stroke-zinc-800" strokeWidth="1" />
            <text x={PAD.l - 8} y={t.y + 4} textAnchor="end" className="fill-zinc-400 text-[11px]">{t.v}</text>
          </g>
        ))}
        {xTicks.map((t, i) => (
          <text key={i} x={t.x} y={H - 8} textAnchor={i === 0 ? "start" : i === xTicks.length - 1 ? "end" : "middle"} className="fill-zinc-400 text-[11px]">
            {t.label}
          </text>
        ))}
        {goalY !== null && (
          <g>
            <line x1={PAD.l} x2={W - PAD.r} y1={goalY} y2={goalY} strokeDasharray="4 4" strokeWidth="1" className="stroke-zinc-400 dark:stroke-zinc-500" />
            <text x={W - PAD.r} y={goalY - 6} textAnchor="end" className="fill-zinc-500 text-[11px]">Goal {goal} kg</text>
          </g>
        )}
        {hover && <line x1={hover.x} x2={hover.x} y1={PAD.t} y2={H - PAD.b} className="stroke-zinc-300 dark:stroke-zinc-600" strokeWidth="1" />}
        <path d={path} fill="none" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="stroke-violet-600 dark:stroke-violet-400" />
        {pts.map((p) => (
          <circle key={p.date} cx={p.x} cy={p.y} r={hover?.date === p.date ? 5 : 4} strokeWidth="2" className="fill-violet-600 stroke-white dark:fill-violet-400 dark:stroke-zinc-900" />
        ))}
      </svg>
      {hover && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs shadow-sm dark:border-zinc-700 dark:bg-zinc-900"
          style={{ left: `${(hover.x / W) * 100}%`, top: `${(hover.y / H) * 100}%`, marginTop: -10 }}
        >
          <div className="font-semibold tabular-nums">{hover.weight} kg</div>
          <div className="text-zinc-500">{fmtShort(hover.date)}</div>
        </div>
      )}
    </div>
  );
}
