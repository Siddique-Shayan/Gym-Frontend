import { motion } from "motion/react";
import { GoogleLogin } from "@react-oauth/google";
import { CalendarCheck, Dumbbell, Flame, RefreshCw, Timer, WifiOff } from "lucide-react";
import { Button, ErrorNote } from "./ui";

export const GOOGLE_ENABLED = !!import.meta.env.VITE_GOOGLE_CLIENT_ID;

const FEATURES = [
  [CalendarCheck, "Plan your split & log every day"],
  [Timer, "Clock in, rest timers, set tracking"],
  [Flame, "Streaks, PRs and weight trends"],
];

function Logo({ light }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white shadow-md shadow-violet-600/30">
        <Dumbbell size={20} strokeWidth={2.4} />
      </span>
      <span className={light ? "text-xl font-bold tracking-tight text-white" : "text-xl font-bold tracking-tight"}>GYM</span>
    </div>
  );
}

// Shared shell for the Login and Sign-up pages: brand panel + form column.
export default function AuthLayout({ title, subtitle, offline, error, onRetry, children, footer }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-zinc-950 p-12 text-white lg:flex lg:flex-col">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-violet-600/40 blur-3xl" />
        <div className="absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-fuchsia-600/30 blur-3xl" />
        <div className="relative">
          <Logo light />
        </div>
        <div className="relative mt-auto">
          <motion.h2 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="max-w-md text-4xl font-semibold leading-tight tracking-tight">
            Show up. Log it. <span className="bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-transparent">Get stronger.</span>
          </motion.h2>
          <ul className="mt-8 space-y-3">
            {FEATURES.map(([Icon, text], i) => (
              <motion.li key={text} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.08 }} className="flex items-center gap-3 text-white/80">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                  <Icon size={16} />
                </span>
                {text}
              </motion.li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-12">
        <motion.div key={title} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          {offline ? (
            <div className="space-y-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/40">
                <WifiOff size={22} />
              </span>
              <h1 className="text-2xl font-semibold tracking-tight">Can't reach the server</h1>
              <ErrorNote error={error} />
              <Button className="w-full" onClick={onRetry}>
                <RefreshCw size={16} /> Retry
              </Button>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
              {subtitle && <p className="mt-1 text-sm text-zinc-500">{subtitle}</p>}
              {children}
              {footer && <div className="mt-8 border-t border-zinc-100 pt-6 text-center text-sm text-zinc-500 dark:border-zinc-800">{footer}</div>}
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}

export function GoogleButton({ onCredential, onError, text }) {
  if (!GOOGLE_ENABLED) return null;
  return (
    <div className="mt-8">
      <div className="flex justify-center">
        <GoogleLogin onSuccess={({ credential }) => onCredential(credential)} onError={onError} shape="pill" width="320" text={text} />
      </div>
      <div className="my-6 flex items-center gap-3 text-xs text-zinc-400">
        <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" /> or with password <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
      </div>
    </div>
  );
}
