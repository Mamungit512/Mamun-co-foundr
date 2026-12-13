// When the admin pages offer the semester report, and how an admin turns the
// offer off. Pure functions, so every rule can be tested without a browser.

import type { Semester } from "@/lib/semesters";

const DAY_MS = 86_400_000;

/** The banner appears this many days before a semester ends. */
export const LEAD_DAYS = 14;
/** ...and stays this many days after, so a report is easy to find late. */
export const TAIL_DAYS = 60;

/**
 * The semester to offer a report for right now, or null. A semester is offered
 * from two weeks before it ends until two months after. If windows ever
 * overlap, the most recent semester wins.
 */
export function bannerSemester(
  semesters: Semester[],
  now: Date,
): Semester | null {
  const t = now.getTime();
  const offered = semesters.filter((s) => {
    const end = new Date(s.endsAt).getTime();
    return (
      new Date(s.startsAt).getTime() <= t &&
      t >= end - LEAD_DAYS * DAY_MS &&
      t < end + TAIL_DAYS * DAY_MS
    );
  });
  offered.sort(
    (a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime(),
  );
  return offered[0] ?? null;
}

export type BannerCopy = { title: string; body: string; action: string };

/** What the banner says: one wording while the semester runs out, another once it is over. */
export function bannerCopy(semester: Semester, now: Date): BannerCopy {
  if (now.getTime() >= new Date(semester.endsAt).getTime()) {
    return {
      title: `Your ${semester.label} report is ready`,
      body: "See how the semester went, then save it as a PDF to forward.",
      action: "Open the report",
    };
  }
  return {
    title: `${semester.label} is almost over`,
    body: "Preview the report now. Numbers are counted up to today.",
    action: "Preview the report",
  };
}

/**
 * The semester to select when the report tab opens: the one asked for in the
 * link if the school has it, otherwise the newest.
 */
export function pickInitialSemester(
  semesters: Semester[],
  requestedId: string | null,
): string {
  return (
    semesters.find((s) => s.id === requestedId)?.id ?? semesters[0]?.id ?? ""
  );
}

// ---------------------------------------------------------------------------
// Dismissal. Remembered in this browser, per school and per semester, so
// dismissing Fall 2026 does not hide Spring 2027 when its turn comes.
// ---------------------------------------------------------------------------

export type StorageLike = Pick<Storage, "getItem" | "setItem">;

export const dismissKey = (orgId: string, semesterId: string) =>
  `semesterReportBanner:${orgId}:${semesterId}`;

/** Storage can be missing or throw (private windows, blocked site data). */
export function browserStorage(): StorageLike | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function isDismissed(
  storage: StorageLike | null,
  orgId: string,
  semesterId: string,
): boolean {
  try {
    return storage?.getItem(dismissKey(orgId, semesterId)) === "1";
  } catch {
    return false;
  }
}

export function dismiss(
  storage: StorageLike | null,
  orgId: string,
  semesterId: string,
): void {
  try {
    storage?.setItem(dismissKey(orgId, semesterId), "1");
  } catch {
    // Not remembered, so the banner may come back. Nothing else to do.
  }
}
