import { describe, it, expect } from "vitest";
import {
  defaultTerms,
  findSemester,
  formatDay,
  formatSemesterRange,
  isInSemester,
  listSemesters,
  nextSemester,
  previousSemester,
  semesterContaining,
  seasonForMonth,
  type Semester,
} from "../semesters";

const NOW = new Date("2026-12-12T12:00:00Z");
const terms2026 = defaultTerms(new Date("2026-01-10T12:00:00Z"), NOW);
const ids = (list: (Semester | null)[]) => list.map((s) => s?.id ?? null);

describe("seasonForMonth", () => {
  it("maps every month to its season", () => {
    const seasons = Array.from({ length: 12 }, (_, i) => seasonForMonth(i + 1));
    expect(seasons).toEqual([
      "spring", "spring", "spring", "spring", "spring",
      "summer", "summer",
      "fall", "fall", "fall", "fall", "fall",
    ]);
  });
});

describe("defaultTerms", () => {
  it("runs from the join date's term through the one after now, oldest first", () => {
    expect(ids(terms2026)).toEqual([
      "spring-2026",
      "summer-2026",
      "fall-2026",
      "spring-2027",
    ]);
  });

  it("builds Fall 2026 from Aug 1 to Jan 1, Austin time", () => {
    expect(findSemester(terms2026, "fall-2026")).toEqual({
      id: "fall-2026",
      label: "Fall 2026",
      // Aug 1 is daylight time (UTC-5); Jan 1 is standard time (UTC-6).
      startsAt: "2026-08-01T05:00:00.000Z",
      endsAt: "2027-01-01T06:00:00.000Z",
      status: "estimated",
    });
  });

  it("leaves no gap and no overlap between terms", () => {
    for (let i = 1; i < terms2026.length; i++) {
      expect(terms2026[i].startsAt).toBe(terms2026[i - 1].endsAt);
    }
  });

  it("marks every default term estimated", () => {
    expect(terms2026.every((t) => t.status === "estimated")).toBe(true);
  });

  it("crosses the new year", () => {
    const terms = defaultTerms(
      new Date("2025-11-01T12:00:00Z"),
      new Date("2026-02-01T12:00:00Z"),
    );
    expect(ids(terms)).toEqual([
      "fall-2025",
      "spring-2026",
      "summer-2026",
    ]);
  });

  it("covers a school that joined this term", () => {
    const terms = defaultTerms(new Date("2026-09-01T12:00:00Z"), NOW);
    expect(ids(terms)).toEqual(["fall-2026", "spring-2027"]);
  });

  it("copes with a join date after now by starting at now", () => {
    const terms = defaultTerms(new Date("2027-03-01T12:00:00Z"), NOW);
    expect(ids(terms)).toEqual(["fall-2026", "spring-2027"]);
  });

  it("rejects a year that is not a sensible calendar year", () => {
    expect(() => defaultTerms(new Date("1999-06-01T12:00:00Z"), NOW)).toThrow(
      RangeError,
    );
  });
});

describe("findSemester", () => {
  it("finds a term the school has", () => {
    expect(findSemester(terms2026, "fall-2026")?.label).toBe("Fall 2026");
  });

  it.each([
    null,
    undefined,
    "",
    "Fall-2026",
    "fall-26",
    "winter-2026",
    "fall-2031",
    " fall-2026",
    "fall-2026\n",
  ])("returns null for %j", (value) => {
    expect(findSemester(terms2026, value)).toBeNull();
  });
});

describe("semesterContaining", () => {
  it("reads boundaries in Austin time, not UTC", () => {
    // 04:59:59Z on Aug 1 is 11:59:59pm on Jul 31 in Austin.
    expect(
      semesterContaining(terms2026, new Date("2026-08-01T04:59:59Z"))?.id,
    ).toBe("summer-2026");
    expect(
      semesterContaining(terms2026, new Date("2026-08-01T05:00:00Z"))?.id,
    ).toBe("fall-2026");
  });

  it("rolls over at midnight on New Year's in Austin", () => {
    expect(
      semesterContaining(terms2026, new Date("2027-01-01T05:59:59Z"))?.id,
    ).toBe("fall-2026");
    expect(
      semesterContaining(terms2026, new Date("2027-01-01T06:00:00Z"))?.id,
    ).toBe("spring-2027");
  });

  it("returns null before the first term and after the last", () => {
    expect(
      semesterContaining(terms2026, new Date("2025-12-31T12:00:00Z")),
    ).toBeNull();
    expect(
      semesterContaining(terms2026, new Date("2027-06-01T12:00:00Z")),
    ).toBeNull();
  });
});

describe("isInSemester", () => {
  const fall = findSemester(terms2026, "fall-2026")!;

  it("includes the first instant and excludes the end", () => {
    expect(isInSemester(fall.startsAt, fall)).toBe(true);
    expect(isInSemester("2026-12-12T18:00:00Z", fall)).toBe(true);
    expect(isInSemester("2026-08-01T04:59:59Z", fall)).toBe(false);
    expect(isInSemester(fall.endsAt, fall)).toBe(false);
  });

  it("puts every moment in exactly one term", () => {
    const iso = "2027-01-01T05:59:59Z";
    const hits = terms2026.filter((t) => isInSemester(iso, t));
    expect(ids(hits)).toEqual(["fall-2026"]);
  });
});

describe("previousSemester and nextSemester", () => {
  it("steps through the list", () => {
    expect(previousSemester(terms2026, "fall-2026")?.id).toBe("summer-2026");
    expect(previousSemester(terms2026, "summer-2026")?.id).toBe("spring-2026");
    expect(nextSemester(terms2026, "fall-2026")?.id).toBe("spring-2027");
  });

  it("returns null at the ends of the list, so there is no last-semester comparison", () => {
    expect(previousSemester(terms2026, "spring-2026")).toBeNull();
    expect(nextSemester(terms2026, "spring-2027")).toBeNull();
  });

  it("returns null for an id the school does not have", () => {
    expect(previousSemester(terms2026, "fall-2031")).toBeNull();
    expect(nextSemester(terms2026, "fall-2031")).toBeNull();
  });

  it("does not depend on the order of the list", () => {
    const shuffled = [terms2026[2], terms2026[0], terms2026[3], terms2026[1]];
    expect(previousSemester(shuffled, "fall-2026")?.id).toBe("summer-2026");
    expect(nextSemester(shuffled, "fall-2026")?.id).toBe("spring-2027");
  });
});

describe("listSemesters", () => {
  it("lists newest first and leaves out the future term", () => {
    expect(ids(listSemesters(terms2026, NOW))).toEqual([
      "fall-2026",
      "summer-2026",
      "spring-2026",
    ]);
  });

  it("offers nothing before the first term has started", () => {
    expect(listSemesters(terms2026, new Date("2025-12-01T12:00:00Z"))).toEqual(
      [],
    );
  });
});

describe("a school with its own dates", () => {
  // A term list that did not come from the calendar rule: a school that has
  // confirmed real dates, with a different start. The helpers must follow it.
  const custom: Semester[] = [
    {
      id: "fall-2026",
      label: "Fall 2026",
      startsAt: "2026-08-24T05:00:00.000Z",
      endsAt: "2027-01-12T06:00:00.000Z",
      status: "confirmed",
    },
    {
      id: "spring-2027",
      label: "Spring 2027",
      startsAt: "2027-01-12T06:00:00.000Z",
      endsAt: "2027-05-20T05:00:00.000Z",
      status: "confirmed",
    },
  ];

  it("uses the school's dates for boundaries", () => {
    expect(
      semesterContaining(custom, new Date("2026-08-20T12:00:00Z")),
    ).toBeNull();
    expect(
      semesterContaining(custom, new Date("2026-12-31T12:00:00Z"))?.id,
    ).toBe("fall-2026");
    expect(
      semesterContaining(custom, new Date("2027-01-12T06:00:00Z"))?.id,
    ).toBe("spring-2027");
  });

  it("navigates by the list, not the calendar", () => {
    expect(nextSemester(custom, "fall-2026")?.id).toBe("spring-2027");
    expect(previousSemester(custom, "fall-2026")).toBeNull();
  });
});

describe("formatSemesterRange", () => {
  it("shows the first and last day counted, in Austin time", () => {
    const fall = findSemester(terms2026, "fall-2026")!;
    expect(formatSemesterRange(fall)).toBe("Aug 1, 2026 to Dec 31, 2026");
  });

  it("shows a range that crosses a year", () => {
    const spring = findSemester(terms2026, "spring-2027")!;
    expect(formatSemesterRange(spring)).toBe("Jan 1, 2027 to May 31, 2027");
  });
});

describe("formatDay", () => {
  it("reads the day in Austin, not UTC", () => {
    // 3am UTC on Dec 13 is still the evening of Dec 12 in Austin.
    expect(formatDay("2026-12-13T03:00:00Z")).toBe("Dec 12, 2026");
  });
});
