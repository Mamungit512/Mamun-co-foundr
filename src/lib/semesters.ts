// Semesters ("terms") for the semester report.
//
// Every helper here works on a list of terms, so where the list comes from can
// change without touching them. A school with published academic dates supplies
// them term by term, and any term it has no dates for falls back to the
// calendar rule below.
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
  /**
   * First instant no longer counted (exclusive), as an ISO string. A school's
   * published terms can leave a break before the next one starts.
   */
  endsAt: string;
  /** "estimated" unless the dates are the school's published ones. */
  status: "estimated" | "confirmed";
};

/** A school's published dates for one term, as calendar days in its timezone. */
export type TermDates = {
  /** e.g. "fall-2026". */
  id: string;
  /** First day counted, "YYYY-MM-DD". */
  firstDay: string;
  /** Last day counted, "YYYY-MM-DD". */
  lastDay: string;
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

// The UTC instant at which a wall clock in `timeZone` reads midnight at the
// start of the given day. A day past the end of its month rolls over. Daylight
// saving changes at 2am, so that midnight is never ambiguous.
function dayStartUtc(
  year: number,
  month: number,
  day: number,
  timeZone: string,
): Date {
  const guess = Date.UTC(year, month - 1, day);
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

function priorSeason({ season, year }: SeasonYear): SeasonYear {
  if (season === "fall") return { season: "summer", year };
  if (season === "summer") return { season: "spring", year };
  return { season: "fall", year: year - 1 };
}

const termId = ({ season, year }: SeasonYear) => `${season}-${year}`;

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
    id: termId(sy),
    label: `${SEASON_LABELS[sy.season]} ${sy.year}`,
    startsAt: dayStartUtc(
      sy.year,
      SEASON_START_MONTH[sy.season],
      1,
      timeZone,
    ).toISOString(),
    endsAt: dayStartUtc(
      next.year,
      SEASON_START_MONTH[next.season],
      1,
      timeZone,
    ).toISOString(),
    status: "estimated",
  };
}

// The start and exclusive end of a published term.
function publishedBounds(dates: TermDates, timeZone: string) {
  const at = (day: string, plus: number) => {
    const [y, m, d] = day.split("-").map(Number);
    return dayStartUtc(y, m, d + plus, timeZone).toISOString();
  };
  return { startsAt: at(dates.firstDay, 0), endsAt: at(dates.lastDay, 1) };
}

// One term: the school's published dates if it has them, otherwise the calendar
// rule, fitted around any published neighbor so that two terms never overlap.
function buildTerm(
  sy: SeasonYear,
  published: TermDates[],
  timeZone: string,
): Semester {
  const boundsFor = (which: SeasonYear) => {
    const dates = published.find((t) => t.id === termId(which));
    return dates ? publishedBounds(dates, timeZone) : null;
  };
  const term = calendarTerm(sy, timeZone);
  const own = boundsFor(sy);
  if (own) return { ...term, ...own, status: "confirmed" };

  const before = boundsFor(priorSeason(sy));
  const after = boundsFor(nextSeason(sy));
  return {
    ...term,
    // ISO strings in the same format sort chronologically.
    startsAt:
      before && before.endsAt > term.startsAt ? before.endsAt : term.startsAt,
    // Runs right up to the next published term, so the days in between are
    // still counted somewhere.
    endsAt: after ? after.startsAt : term.endsAt,
  };
}

/**
 * The term list for a school, oldest first: every term that had not ended by
 * `since` (when the school joined) through the one after the calendar season
 * containing `now`. The extra future term lets the report say what comes next.
 * Terms without `published` dates are "estimated".
 */
export function defaultTerms(
  since: Date,
  now: Date = new Date(),
  timeZone: string = SCHOOL_TIME_ZONE,
  published: TermDates[] = [],
): Semester[] {
  const from = since > now ? now : since;
  // One season early: a published term can start after its season does, which
  // leaves `from` still inside the term before.
  const start = priorSeason(seasonYearAt(from, timeZone));
  const end = nextSeason(seasonYearAt(now, timeZone));
  const terms: Semester[] = [];
  for (
    let sy = start;
    ordinal(sy) <= ordinal(end);
    sy = nextSeason(sy)
  ) {
    terms.push(buildTerm(sy, published, timeZone));
  }
  return terms.filter((t) => new Date(t.endsAt) > from);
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
 * Dec 31, 2026". The end of a semester is exclusive, so the last day shown is
 * the day before it.
 */
export function formatSemesterRange(
  semester: Pick<Semester, "startsAt" | "endsAt">,
  timeZone: string = SCHOOL_TIME_ZONE,
): string {
  const lastInstant = new Date(new Date(semester.endsAt).getTime() - 1);
  return `${formatDay(semester.startsAt, timeZone)} to ${formatDay(lastInstant.toISOString(), timeZone)}`;
}
