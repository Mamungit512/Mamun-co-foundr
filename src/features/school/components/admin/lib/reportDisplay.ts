// How the report's numbers are drawn. A bar's length is itself a number, so
// these helpers keep the small-count rule for bars and comparisons too, not
// just for text.

import { formatCount, isSmallCount } from "@/lib/smallCount";

/** Width shown for a count of 1 to 4: visibly "some", never a measurement. */
export const SLIVER_PCT = 4;

export type BarRow = {
  key: string;
  label: string;
  /** "42", or "fewer than 5". */
  countText: string;
  /** 0 to 100, as a share of the longest row. */
  widthPct: number;
};

/**
 * Turns counts into labelled bars. Rows with 1 to 4 get a fixed sliver, and
 * the longest bar is measured against rows that are safe to show, so a bar
 * cannot be used to read a small count back.
 */
export function barRows(
  rows: { key: string; label: string; count: number }[],
): BarRow[] {
  const longest = Math.max(
    0,
    ...rows.filter((r) => !isSmallCount(r.count)).map((r) => r.count),
  );
  return rows.map((r) => ({
    key: r.key,
    label: r.label,
    countText: formatCount(r.count),
    widthPct: isSmallCount(r.count)
      ? SLIVER_PCT
      : longest === 0 || r.count === 0
        ? 0
        : Math.max(1, Math.round((r.count / longest) * 100)),
  }));
}

export type Change = { direction: "up" | "down" | "same"; text: string };

/**
 * "Up 14 vs Summer 2026". Null when there is nothing to compare to, or when
 * either number is a small count: a difference would give it away.
 */
export function changeVs(
  current: number,
  previous: number | null,
  previousLabel: string,
): Change | null {
  if (previous === null || isSmallCount(current) || isSmallCount(previous)) {
    return null;
  }
  const diff = current - previous;
  if (diff === 0) {
    return { direction: "same", text: `No change vs ${previousLabel}` };
  }
  const amount = Math.abs(diff).toLocaleString("en-US");
  return diff > 0
    ? { direction: "up", text: `Up ${amount} vs ${previousLabel}` }
    : { direction: "down", text: `Down ${amount} vs ${previousLabel}` };
}
