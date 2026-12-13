// The rules for what a report may show about a handful of students. The story
// and the report layout both read from here, so they can never disagree.

import { isSmallCount } from "@/lib/smallCount";
import type { MeetupMetrics } from "./semesterMath";

/**
 * The acceptance rate as a whole percent, or null when stating it would give a
 * small count away (1 of 5 is 20%, and anyone can work that back). It is only
 * shown when the answers, the confirmed and the declined are each safe.
 */
export function acceptancePercent(m: MeetupMetrics): number | null {
  if (m.acceptanceRate === null) return null;
  if (
    isSmallCount(m.confirmed + m.declined) ||
    isSmallCount(m.confirmed) ||
    isSmallCount(m.declined)
  ) {
    return null;
  }
  return Math.round(m.acceptanceRate * 100);
}

/**
 * Campus spots worth naming. A spot named in a handful of meetups points at
 * the students who used it, so none are shown until there are enough meetups.
 */
export function spotsToShow<T>(
  m: MeetupMetrics,
  locations: T[],
  max: number,
): T[] {
  if (m.proposed === 0 || isSmallCount(m.proposed)) return [];
  return locations.slice(0, max);
}
