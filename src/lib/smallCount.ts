// Small counts are not reported exactly. A report that says "2 students
// proposed a meetup" can identify those students to anyone who knows the
// campus, so anything from 1 to 4 is shown as "fewer than 5". Zero is safe to
// show (it identifies nobody) and so is 5 or more.

export const SMALL_COUNT_THRESHOLD = 5;

function assertCount(n: number): void {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`Expected a non-negative whole number, got ${n}`);
  }
}

/** True for counts from 1 to 4, the ones that must not be shown exactly. */
export function isSmallCount(n: number): boolean {
  assertCount(n);
  return n > 0 && n < SMALL_COUNT_THRESHOLD;
}

/** "1,204", "0", or "fewer than 5". */
export function formatCount(n: number): string {
  return isSmallCount(n)
    ? `fewer than ${SMALL_COUNT_THRESHOLD}`
    : n.toLocaleString("en-US");
}

/**
 * "1,204 students", "fewer than 5 students", "0 students". Takes the plural
 * noun only: 1 is always suppressed, so a singular is never needed.
 */
export function countPhrase(n: number, pluralNoun: string): string {
  return `${formatCount(n)} ${pluralNoun}`;
}
