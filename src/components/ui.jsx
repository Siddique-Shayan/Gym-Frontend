import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Dumbbell, Eye, EyeOff, X } from "lucide-react";
import { cx, inputCls } from "../lib/cx";
import { TYPE_STYLE } from "../lib/constants";

export function Button({ variant = "primary", size = "md", className, ...p }) {
  const v = {
    primary: "bg-zinc-900 text-white shadow-sm hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200",
    accent: "bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white shadow-md shadow-violet-600/20 hover:brightness-110",
    ghost: "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800",
    outline: "border border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800",
    danger: "text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40",
    soft: "bg-violet-50 text-violet-700 hover:bg-violet-100 dark:bg-violet-500/10 dark:text-violet-300 dark:hover:bg-violet-500/20",
  }[variant];
  const s = { sm: "h-8 px-2.5 text-xs", md: "h-10 px-4 text-sm", lg: "h-12 px-6 text-base", icon: "h-9 w-9" }[size];
  return (
    <button
      className={cx(
        "inline-flex select-none items-center justify-center gap-2 rounded-xl font-medium transition active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
        v,
        s,
        className
      )}
      {...p}
    />
  );
}

export function Card({ className, ...p }) {
  return <div className={cx("rounded-2xl border border-zinc-200/80 bg-white shadow-sm shadow-zinc-900/[0.03] dark:border-zinc-800 dark:bg-zinc-900", className)} {...p} />;
}

export function TypeChip({ type, faded, className }) {
  return (
    <span className={cx("inline-block truncate rounded-md px-1.5 py-0.5 text-[11px] font-medium leading-tight", TYPE_STYLE[type] || TYPE_STYLE.Workout, faded && "opacity-50", className)}>
      {type}
    </span>
  );
}

export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/40 backdrop-blur-sm sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className={cx("flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl dark:bg-zinc-900", wide ? "sm:max-w-2xl" : "sm:max-w-lg")}
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", damping: 28, stiffness: 340 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
              <h2 className="truncate font-semibold">{title}</h2>
              <button onClick={onClose} className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Spinner({ label = "Loading…" }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-sm text-zinc-400">
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-200 border-t-violet-600 dark:border-zinc-700" />
      {label}
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cx("animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800", className)} />;
}

export function ErrorNote({ error }) {
  if (!error) return null;
  return <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>;
}

export function PasswordInput({ className, ...p }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input type={show ? "text" : "password"} className={cx(inputCls, "pr-10", className)} {...p} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-zinc-400 transition hover:text-zinc-700 dark:hover:text-zinc-200"
        aria-label={show ? "Hide password" : "Show password"}
        title={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

export function Avatar({ user, size = 36 }) {
  const [broken, setBroken] = useState(false);
  const initials = (user?.name || user?.userName || "?").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  if (user?.avatar && !broken)
    return <img src={user.avatar} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} style={{ width: size, height: size }} className="shrink-0 rounded-full object-cover ring-2 ring-white dark:ring-zinc-900" />;
  return (
    <span style={{ width: size, height: size, fontSize: size * 0.38 }} className="flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 font-semibold text-white">
      {initials}
    </span>
  );
}

// ExerciseDB GIF thumbnail with a graceful fallback
export function ExerciseThumb({ src, size = 48, className }) {
  const [broken, setBroken] = useState(false);
  if (src && !broken)
    return (
      <img
        src={src}
        alt=""
        loading="lazy"
        onError={() => setBroken(true)}
        style={{ width: size, height: size }}
        className={cx("shrink-0 rounded-xl border border-zinc-100 bg-white object-contain dark:border-zinc-800", className)}
      />
    );
  return (
    <span style={{ width: size, height: size }} className={cx("flex shrink-0 items-center justify-center rounded-xl bg-zinc-100 text-zinc-400 dark:bg-zinc-800", className)}>
      <Dumbbell size={size * 0.42} />
    </span>
  );
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-zinc-500">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Stat({ icon: Icon, label, value, hint, tone = "zinc" }) {
  const tones = {
    zinc: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
    orange: "bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-400",
    violet: "bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400",
    emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400",
    sky: "bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400",
  };
  return (
    <Card className="flex items-center gap-3 p-4">
      <span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", tones[tone])}>
        <Icon size={18} />
      </span>
      <div className="min-w-0">
        <div className="truncate text-lg font-semibold tabular-nums leading-tight">{value}</div>
        <div className="truncate text-xs text-zinc-500">
          {label}
          {hint && <span className="text-zinc-400"> · {hint}</span>}
        </div>
      </div>
    </Card>
  );
}

export function Segmented({ value, onChange, options, className }) {
  const id = options.map((o) => o[0]).join("-");
  return (
    <div className={cx("inline-flex rounded-xl bg-zinc-100 p-1 text-sm dark:bg-zinc-800", className)}>
      {options.map(([k, label]) => (
        <button key={k} onClick={() => onChange(k)} className="relative rounded-lg px-3 py-1.5 font-medium">
          {value === k && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-lg bg-white shadow-sm dark:bg-zinc-900" transition={{ type: "spring", damping: 30, stiffness: 400 }} />}
          <span className={cx("relative", value === k ? "text-zinc-900 dark:text-white" : "text-zinc-500")}>{label}</span>
        </button>
      ))}
    </div>
  );
}

export function Pill({ active, onClick, children, className }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        "rounded-full border px-3 py-1.5 text-sm font-medium transition active:scale-95",
        active
          ? "border-transparent bg-zinc-900 text-white shadow-sm dark:bg-white dark:text-zinc-900"
          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-white",
        className
      )}
    >
      {children}
    </button>
  );
}
