import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Minus, Ruler, Scale, Target, TrendingDown, TrendingUp } from "lucide-react";
import { api } from "../lib/api";
import { useStore } from "../lib/storeContext";
import { patchDay } from "../lib/dayApi";
import { addDays, fmtLong, fmtShort, todayKey } from "../lib/date";
import { cx, inputCls } from "../lib/cx";
import { Button, Card, ErrorNote, PageHeader, Segmented, Spinner, Stat } from "../components/ui";
import WeightChart from "../components/WeightChart";

const RANGES = { "1M": 30, "3M": 90, "6M": 182, "1Y": 365, All: Infinity };

export default function Weight() {
  const { user } = useStore();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [range, setRange] = useState("3M");
  const [date, setDate] = useState(todayKey());
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => api("/weights").then(setData).catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  const shown = useMemo(() => {
    if (!data) return [];
    if (RANGES[range] === Infinity) return data;
    const from = addDays(todayKey(), -RANGES[range]);
    return data.filter((d) => d.date >= from);
  }, [data, range]);

  const stats = useMemo(() => {
    if (!data?.length) return null;
    const last = data.at(-1);
    const diff = (days) => {
      const from = addDays(last.date, -days);
      const base = data.find((d) => d.date >= from);
      return base && base !== last ? +(last.weight - base.weight).toFixed(1) : null;
    };
    const bmi = user?.heightCm ? +(last.weight / (user.heightCm / 100) ** 2).toFixed(1) : null;
    return { current: last, d7: diff(7), d30: diff(30), bmi };
  }, [data, user]);

  const add = async (e) => {
    e.preventDefault();
    if (!value) return;
    setBusy(true);
    try {
      await patchDay(date, { bodyWeight: Number(value) });
      setValue("");
      await load();
      toast.success(`Logged ${value} kg for ${fmtShort(date)}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!data && !error) return <Spinner />;

  const fmtDiff = (v) => (v === null ? "—" : `${v > 0 ? "+" : ""}${v} kg`);
  const trendIcon = (v) => (v === null || v === 0 ? Minus : v > 0 ? TrendingUp : TrendingDown);
  const toGoal = stats && user?.goalWeight ? +(stats.current.weight - user.goalWeight).toFixed(1) : null;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Weight" subtitle="Log it whenever you like — no need to do it daily." />
      <ErrorNote error={error} />

      <Card className="mb-6 p-4">
        <form onSubmit={add} className="flex flex-wrap items-end gap-3">
          <label className="text-xs font-medium text-zinc-500">
            Date
            <input type="date" className={cx(inputCls, "mt-1")} value={date} max={todayKey()} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label className="text-xs font-medium text-zinc-500">
            Weight (kg)
            <input type="number" inputMode="decimal" step="0.1" min="20" max="400" className={cx(inputCls, "mt-1 w-32")} value={value} onChange={(e) => setValue(e.target.value)} placeholder="e.g. 72.4" required />
          </label>
          <Button variant="accent" disabled={busy}>
            <Scale size={16} /> {busy ? "Saving…" : "Log weight"}
          </Button>
        </form>
      </Card>

      {stats && (
        <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat icon={Scale} tone="emerald" label="Current" value={`${stats.current.weight} kg`} hint={fmtShort(stats.current.date)} />
          <Stat icon={trendIcon(stats.d7)} tone="sky" label="7 days" value={fmtDiff(stats.d7)} />
          <Stat icon={trendIcon(stats.d30)} tone="violet" label="30 days" value={fmtDiff(stats.d30)} />
          {toGoal !== null ? (
            <Stat icon={Target} tone="orange" label={`To goal (${user.goalWeight} kg)`} value={toGoal === 0 ? "Reached!" : `${Math.abs(toGoal)} kg`} />
          ) : stats.bmi ? (
            <Stat icon={Ruler} tone="orange" label="BMI" value={stats.bmi} />
          ) : (
            <Link to="/profile">
              <Stat icon={Target} tone="orange" label="Set a goal in Profile" value="—" />
            </Link>
          )}
        </div>
      )}

      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Bodyweight (kg)</h2>
          <Segmented value={range} onChange={setRange} options={Object.keys(RANGES).map((r) => [r, r])} className="text-xs" />
        </div>
        <WeightChart data={shown} goal={user?.goalWeight} />
      </Card>

      {data?.length > 0 && (
        <Card className="mt-6 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 dark:bg-zinc-800/50">
              <tr className="text-left text-xs text-zinc-500">
                <th className="px-4 py-2.5 font-medium">Date</th>
                <th className="px-4 py-2.5 text-right font-medium">Weight</th>
                <th className="px-4 py-2.5 text-right font-medium">Change</th>
              </tr>
            </thead>
            <tbody>
              {[...data].reverse().slice(0, 30).map((d, i, arr) => {
                const prev = arr[i + 1];
                const ch = prev ? +(d.weight - prev.weight).toFixed(1) : null;
                return (
                  <tr key={d.date} className="border-t border-zinc-100 dark:border-zinc-800">
                    <td className="px-4 py-2.5">
                      <Link to={`/day/${d.date}`} className="hover:underline" title={fmtLong(d.date)}>{fmtShort(d.date)}</Link>
                    </td>
                    <td className="px-4 py-2.5 text-right font-medium tabular-nums">{d.weight} kg</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-zinc-500">{ch === null ? "" : `${ch > 0 ? "+" : ""}${ch}`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
