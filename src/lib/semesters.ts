// Semesters ("terms") for the semester report.
//
// Every helper here works on a list of terms, so where the list comes from can
// change without touching them. Today the list is built from the calendar rule
// below. Later, dates an admin has saved for their school replace those
// defaults term by term.
//
// The calendar rule, read in the school's timezone so a signup at 11pm on
// Jul 31 in Austin counts toward Summer, not Fall:
//
//   Spring  Jan 1 to May 31
//   Summer  Jun 1 to Jul 31
//   Fall    Aug 1 to Dec 31

export const SCHOOL_TIME_ZONE = "America/Chicago";

export type Semester = {
  /** Stable URL-safe id, e.g. "fall-2026". Unique within a school. */
  id: string;
  /** Display name, e.g. "Fall 2026". */
  label: string;
  /** First instant counted in the semester (inclusive), as an ISO string. */
  startsAt: string;
  /** First instant of the next semester (exclusive), as an ISO string. */
  endsAt: string;
  /** "estimated" until someone at the school has set the dates. */
  status: "estimated" | "confirmed";
};

// ---------------------------------------------------------------------------
// Calendar rule (the defaults)
// ---------------------------------------------------------------------------

export type Season = "spring" | "summer" | "fall";

const SEASONS: Season[] = ["spring", "summer", "fall"];

const SEASON_LABELS: Record<Season, string> = {
  spring: "Spring",
  summer: "Summer",
  fall: "Fall",
};

// First month of each season, 1-12.
const SEASON_START_MONTH: Record<Season, number> = {
  spring: 1,
  summer: 6,
  fall: 8,
};

const MIN_YEAR = 2000;
const MAX_YEAR = 2100;

/** Season for a calendar month, 1-12. */
export function seasonForMonth(month: number): Season {
  if (month >= 8) return "fall";
  if (month >= 6) return "summer";
  return "spring";
}

export function seasonLabel(season: Season): string {
  return SEASON_LABELS[season];
}

// Offset of `timeZone` from UTC at the given instant, in milliseconds.
function zoneOffsetMs(instant: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(new Date(instant));
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)!.value);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second"),
  );
  return asUtc - Math.floor(instant / 1000) * 1000;
}

// The UTC instant at which a wall clock in `timeZone` reads midnight on the
// 1st of `month`. Terms start on the 1st, and daylight saving changes at 2am
// in March and November, so the midnight is never ambiguous.
function monthStartUtc(year: number, month: number, timeZone: string): Date {
  const guess = Date.UTC(year, month - 1, 1);
  const first = guess - zoneOffsetMs(guess, timeZone);
  // The guess can land on the other side of a daylight saving change from the
  // true midnight, so settle on the offset that applies at the result.
  return new Date(guess - zoneOffsetMs(first, timeZone));
}

type SeasonYear = { season: Season; year: number };

function nextSeason({ season, year }: SeasonYear): SeasonYear {
  if (season === "spring") return { season: "summer", year };
  if (season === "summer") return { season: "fall", year };
  return { season: "spring", year: year + 1 };
}

// A single number that orders season-years chronologically.
const ordinal = ({ season, year }: SeasonYear) =>
  year * SEASONS.length + SEASONS.indexOf(season);

function seasonYearAt(date: Date, timeZone: string): SeasonYear {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
  }).formatToParts(date);
  const year = Number(parts.find((p) => p.type === "year")!.value);
  const month = Number(parts.find((p) => p.type === "month")!.value);
  return { season: seasonForMonth(month), year };
}

function calendarTerm(sy: SeasonYear, timeZone: string): Semester {
  if (sy.year < MIN_YEAR || sy.year > MAX_YEAR) {
    throw new RangeError(`Semester year out of range: ${sy.year}`);
  }
  const next = nextSeason(sy);
  return {
    id: `${sy.season}-${sy.year}`,
    label: `${SEASON_LABELS[sy.season]} ${sy.year}`,
    startsAt: monthStartUtc(
      sy.year,
      SEASON_START_MONTH[sy.season],
      timeZone,
    ).toISOString(),
    endsAt: monthStartUtc(
      next.year,
      SEASON_START_MONTH[next.season],
      timeZone,
    ).toISOString(),
    status: "estimated",
  };
}

/**
 * The default term list for a school, oldest first: every term from the one
 * containing `since` (when the school joined) through the one after the term
 * containing `now`. The extra future term lets the report say what comes next.
 * All terms are "estimated".
 */
export function defaultTerms(
  since: Date,
  now: Date = new Date(),
  timeZone: string = SCHOOL_TIME_ZONE,
): Semester[] {
  const start = seasonYearAt(since > now ? now : since, timeZone);
  const end = nextSeason(seasonYearAt(now, timeZone));
  const terms: Semester[] = [];
  for (
    let sy = start;
    ordinal(sy) <= ordinal(end);
    sy = nextSeason(sy)
  ) {
    terms.push(calendarTerm(sy, timeZone));
  }
  return terms;
}

// ---------------------------------------------------------------------------
// Helpers on a term list
// ---------------------------------------------------------------------------

const byStart = (a: Semester, b: Semester) =>
  new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime();

/** Reads an id such as "fall-2026" from a URL. Null if the school has no such term. */
export function findSemester(
  terms: Semester[],
  id: string | null | undefined,
): Semester | null {
  return terms.find((t) => t.id === id) ?? null;
}

/** True when the ISO timestamp falls inside the semester (end is exclusive). */
export function isInSemester(iso: string, semester: Semester): boolean {
  const t = new Date(iso).getTime();
  return (
    t >= new Date(semester.startsAt).getTime() &&
    t < new Date(semester.endsAt).getTime()
  );
}

/** The term a moment falls in, or null if it is before or after every term. */
export function semesterContaining(
  terms: Semester[],
  date: Date,
): Semester | null {
  const iso = date.toISOString();
  return terms.find((t) => isInSemester(iso, t)) ?? null;
}

/** The term just before this one, or null for the school's first term. */
export function previousSemester(
  terms: Semester[],
  id: string,
): Semester | null {
  const sorted = [...terms].sort(byStart);
  const i = sorted.findIndex((t) => t.id === id);
  return i > 0 ? sorted[i - 1] : null;
}

/** The term just after this one, or null for the school's last term. */
export function nextSemester(terms: Semester[], id: string): Semester | null {
  const sorted = [...terms].sort(byStart);
  const i = sorted.findIndex((t) => t.id === id);
  return i >= 0 && i < sorted.length - 1 ? sorted[i + 1] : null;
}

/**
 * The terms the report's picker offers, newest first: every term that has
 * started, and none in the future.
 */
export function listSemesters(
  terms: Semester[],
  now: Date = new Date(),
): Semester[] {
  return terms
    .filter((t) => new Date(t.startsAt).getTime() <= now.getTime())
    .sort((a, b) => byStart(b, a));
}

// ---------------------------------------------------------------------------
// Display
// ---------------------------------------------------------------------------

const dayFormat = (timeZone: string) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "short",
    day: "numeric",
    year: "numeric",
  });

/** "Dec 12, 2026", read in the school's timezone. */
export function formatDay(
  iso: string,
  timeZone: string = SCHOOL_TIME_ZONE,
): string {
  return dayFormat(timeZone).format(new Date(iso));
}

/**
 * The dates a report counted, as the school sees them: "Aug 1, 2026 to
 * Dec 31, 2026". The end of a semester is the first instant of the next one,
 * so the last day shown is the day before it.
 */
export function formatSemesterRange(
  semester: Pick<Semester, "startsAt" | "endsAt">,
  timeZone: string = SCHOOL_TIME_ZONE,
): string {
  const lastInstant = new Date(new Date(semester.endsAt).getTime() - 1);
  return `${formatDay(semester.startsAt, timeZone)} to ${formatDay(lastInstant.toISOString(), timeZone)}`;
}
