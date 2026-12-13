// What the generate button says while the report builds. The report comes back
// from one request, so these steps are a readable pace, not a measurement:
// they advance on a timer and hold on the last one until the data arrives.

export const PROGRESS_MESSAGES = [
  "Counting signups…",
  "Matching up pairs…",
  "Tallying campus meetups…",
  "Writing the summary…",
] as const;

/** How long each message stays up. */
export const STEP_MS = 700;

/** The button always spins at least this long, so every message can be read. */
export const MIN_SPIN_MS = PROGRESS_MESSAGES.length * STEP_MS;

/** Which message to show after `elapsedMs`. Holds on the last one. */
export function progressIndex(elapsedMs: number): number {
  if (!(elapsedMs > 0)) return 0;
  return Math.min(
    Math.floor(elapsedMs / STEP_MS),
    PROGRESS_MESSAGES.length - 1,
  );
}
