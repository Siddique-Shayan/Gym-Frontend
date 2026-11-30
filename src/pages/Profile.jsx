import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Clock, Dumbbell, Flame, HeartPulse, KeyRound, LogOut, Save, Trophy } from "lucide-react";
import { api, setToken } from "../lib/api";
import { useStore } from "../lib/storeContext";
import { fmtShort, todayKey } from "../lib/date";
import { inputCls } from "../lib/cx";
import { Avatar, Button, Card, PageHeader, PasswordInput, Skeleton, Stat } from "../components/ui";

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-zinc-500">{label}</span>
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-1 block text-[11px] text-zinc-400">{hint}</span>}
    </label>
  );
}

export default function Profile() {
  const { user, setUser, logout, exerciseMap } = useStore();
  const [f, setF] = useState(() => ({
    name: user.name || "",
    userName: user.userName,
    email: user.email,
    heightCm: user.heightCm ?? "",
    goalWeight: user.goalWeight ?? "",
    weeklyGoal: user.weeklyGoal ?? 4,
    restSeconds: user.restSeconds ?? 90,
  }));
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api(`/days/stats?today=${todayKey()}`).then(setStats).catch(() => {});
  }, []);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      setUser(await api("/profile", { method: "PATCH", body: f }));
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const changePw = async (e) => {
    e.preventDefault();
    try {
      const d = await api("/profile/password", { method: "PUT", body: pw });
      setToken(d.accessToken);
      setUser(d.user);
      setPw({ currentPassword: "", newPassword: "" });
      toast.success(user.hasPassword ? "Password changed — other devices were signed out" : "Password set");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const prs = stats ? Object.entries(stats.prs).sort((a, b) => b[1].e1rm - a[1].e1rm).slice(0, 8) : null;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Profile" />

      <Card className="mb-6 flex flex-wrap items-center gap-4 p-5">
        <Avatar user={user} size={64} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-lg font-semibold">{user.name || user.userName}</div>
          <div className="truncate text-sm text-zinc-500">
            @{user.userName} · {user.email}
          </div>
          <div className="mt-1 flex flex-wrap gap-1.5 text-[11px]">
            {user.google && <span className="rounded-md bg-sky-50 px-1.5 py-0.5 font-medium text-sky-700 dark:bg-sky-500/10 dark:text-sky-300">Google linked</span>}
            {user.createdAt && <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">Member since {new Date(user.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })}</span>}
          </div>
        </div>
        <Button variant="outline" onClick={logout}>
          <LogOut size={16} /> Log out
        </Button>
      </Card>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats ? (
          <>
            <Stat icon={Flame} tone="orange" label="Day streak" value={stats.streak} />
            <Stat icon={Dumbbell} tone="violet" label="Workouts" value={stats.totalWorkouts} />
            <Stat icon={HeartPulse} tone="sky" label="Cardio min" value={stats.totalCardioMin} />
            <Stat icon={Clock} tone="emerald" label="Total volume" value={`${(stats.totalVolume / 1000).toFixed(1)} t`} />
          </>
        ) : (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[74px]" />)
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-4 font-semibold">Details & preferences</h2>
            <form onSubmit={save} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Display name">
                  <input className={inputCls} value={f.name} onChange={set("name")} />
                </Field>
                <Field label="Username">
                  <input className={inputCls} value={f.userName} onChange={set("userName")} required />
                </Field>
                <Field label="Email">
                  <input className={inputCls} type="email" value={f.email} onChange={set("email")} required />
                </Field>
                <Field label="Height (cm)" hint="Used for BMI">
                  <input className={inputCls} type="number" min="0" value={f.heightCm} onChange={set("heightCm")} />
                </Field>
                <Field label="Goal weight (kg)" hint="Shown on your weight chart">
                  <input className={inputCls} type="number" min="0" step="0.1" value={f.goalWeight} onChange={set("goalWeight")} />
                </Field>
                <Field label="Workouts per week goal">
                  <input className={inputCls} type="number" min="1" max="7" value={f.weeklyGoal} onChange={set("weeklyGoal")} />
                </Field>
                <Field label="Rest timer (seconds)" hint="Starts when you tick off a set">
                  <input className={inputCls} type="number" min="15" max="600" step="15" value={f.restSeconds} onChange={set("restSeconds")} />
                </Field>
              </div>
              <Button variant="accent" disabled={saving}>
                <Save size={16} /> {saving ? "Saving…" : "Save changes"}
              </Button>
            </form>
          </Card>

          <Card className="p-5">
            <h2 className="mb-1 flex items-center gap-2 font-semibold">
              <KeyRound size={16} /> {user.hasPassword ? "Change password" : "Set a password"}
            </h2>
            <p className="mb-4 text-sm text-zinc-500">{user.hasPassword ? "Changing it signs out your other devices." : "You sign in with Google — add a password as a backup."}</p>
            <form onSubmit={changePw} className="grid gap-3 sm:grid-cols-2">
              {user.hasPassword && (
                <PasswordInput placeholder="Current password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required autoComplete="current-password" />
              )}
              <PasswordInput placeholder="New password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required minLength={6} autoComplete="new-password" />
              <Button variant="outline" className="sm:col-span-2 sm:justify-self-start">
                Update password
              </Button>
            </form>
          </Card>
        </div>

        <Card className="self-start p-5">
          <h2 className="mb-3 flex items-center gap-2 font-semibold">
            <Trophy size={16} className="text-amber-500" /> Personal records
          </h2>
          {!prs ? (
            <Skeleton className="h-32" />
          ) : prs.length ? (
            <ul className="space-y-3">
              {prs.map(([id, p]) => (
                <li key={id} className="text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="truncate font-medium">{exerciseMap[id]?.name || p.name}</span>
                    <span className="shrink-0 tabular-nums">{p.weight} kg × {p.reps}</span>
                  </div>
                  <div className="flex justify-between text-xs text-zinc-400">
                    <span>{fmtShort(p.date)}</span>
                    <span>est. 1RM {p.e1rm} kg</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-500">No records yet — log some sets with weight.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
