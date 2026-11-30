import { NavLink, Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { CalendarCheck, ChartLine, Dumbbell, LayoutDashboard, LogOut, User } from "lucide-react";
import { useStore } from "../lib/storeContext";
import { cx } from "../lib/cx";
import { Avatar } from "./ui";
import RestTimer from "./RestTimer";

const NAV = [
  { to: "/", label: "Home", icon: LayoutDashboard },
  { to: "/plan", label: "Plan", icon: CalendarCheck },
  { to: "/library", label: "Exercises", icon: Dumbbell },
  { to: "/weight", label: "Weight", icon: ChartLine },
  { to: "/profile", label: "Profile", icon: User },
];

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white shadow-md shadow-violet-600/30">
        <Dumbbell size={18} strokeWidth={2.4} />
      </span>
      <span className="text-lg font-bold tracking-tight">GYM</span>
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useStore();
  const loc = useLocation();
  const section = "/" + (loc.pathname.split("/")[1] || "");
  const activeFor = (to, isActive) => isActive || (to === "/" && section === "/day");

  return (
    <div className="min-h-dvh lg:pl-64">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-zinc-200/80 bg-white/70 px-4 py-5 backdrop-blur-xl lg:flex dark:border-zinc-800 dark:bg-zinc-950/70">
        <Logo />
        <nav className="mt-8 flex flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                cx(
                  "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  activeFor(to, isActive) ? "text-zinc-900 dark:text-white" : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-900 dark:hover:text-white"
                )
              }
            >
              {({ isActive }) => (
                <>
                  {activeFor(to, isActive) && (
                    <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl bg-zinc-100 dark:bg-zinc-800" transition={{ type: "spring", damping: 30, stiffness: 380 }} />
                  )}
                  <Icon size={18} className="relative" />
                  <span className="relative">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-3 rounded-2xl border border-zinc-200/80 p-3 dark:border-zinc-800">
          <Avatar user={user} size={36} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{user?.name || user?.userName}</div>
            <div className="truncate text-xs text-zinc-400">{user?.email}</div>
          </div>
          <button onClick={logout} className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-100 hover:text-red-600 dark:hover:bg-zinc-800" title="Log out" aria-label="Log out">
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-200/70 bg-white/80 px-4 backdrop-blur-xl lg:hidden dark:border-zinc-800 dark:bg-zinc-950/80">
        <Logo />
        <NavLink to="/profile" aria-label="Profile">
          <Avatar user={user} size={32} />
        </NavLink>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-10">
        <AnimatePresence mode="wait">
          <motion.div key={section} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mobile bottom nav */}
      <nav
        className="fixed inset-x-3 bottom-3 z-30 flex justify-around rounded-2xl border border-zinc-200/80 bg-white/90 px-1 py-1.5 shadow-lg backdrop-blur-xl lg:hidden dark:border-zinc-800 dark:bg-zinc-900/90"
        style={{ marginBottom: "env(safe-area-inset-bottom)" }}
      >
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              cx("flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium transition", activeFor(to, isActive) ? "text-violet-600 dark:text-violet-400" : "text-zinc-400")
            }
          >
            <Icon size={20} />
            {label}
          </NavLink>
        ))}
      </nav>

      <RestTimer />
    </div>
  );
}
