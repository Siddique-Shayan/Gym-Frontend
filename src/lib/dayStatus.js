// Status of a logged day, used for calendar dots and the week strip
export function dayStatus(d) {
  if (!d) return null;
  if (d.dayTypes.includes("Skipped")) return "skipped";
  if (d.dayTypes.includes("Rest")) return "rest";
  if (d.dayTypes.length || d.exercises.length || d.cardio.length) return "workout";
  return d.bodyWeight ? "weight" : null;
}

export const STATUS_DOT = {
  workout: "bg-violet-600 dark:bg-violet-400",
  rest: "bg-sky-400",
  skipped: "bg-zinc-300 dark:bg-zinc-600",
  weight: "bg-emerald-500",
};

export const STATUS_LEGEND = [
  ["workout", "Workout"],
  ["rest", "Rest"],
  ["skipped", "Skipped"],
  ["weight", "Weight only"],
];
