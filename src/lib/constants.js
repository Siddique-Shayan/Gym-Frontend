export const MUSCLE_GROUPS = ["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Legs", "Core"];

export const WORKOUT_TYPES = ["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Legs", "Core", "Push", "Pull", "Full Body", "Cardio"];
export const OFF_TYPES = ["Rest", "Skipped"];
export const ALL_TYPES = [...WORKOUT_TYPES, ...OFF_TYPES];

// Subtle tints; the text label always carries the meaning.
export const TYPE_STYLE = {
  Chest: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300",
  Back: "bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300",
  Shoulders: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
  Biceps: "bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300",
  Triceps: "bg-fuchsia-50 text-fuchsia-700 dark:bg-fuchsia-950/50 dark:text-fuchsia-300",
  Legs: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
  Core: "bg-orange-50 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300",
  Push: "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300",
  Pull: "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300",
  "Full Body": "bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300",
  Cardio: "bg-cyan-50 text-cyan-700 dark:bg-cyan-950/50 dark:text-cyan-300",
  Workout: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300",
  Rest: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
  Skipped: "bg-zinc-100 text-zinc-500 line-through dark:bg-zinc-800 dark:text-zinc-400",
};
