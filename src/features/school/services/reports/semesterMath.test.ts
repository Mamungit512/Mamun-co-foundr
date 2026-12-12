import { describe, expect, it } from "vitest";
import { defaultTerms, findSemester } from "@/lib/semesters";
import {
  buildSemesterReport,
  collegeLabel,
  computeMetrics,
  hasActivity,
  type SemesterInputs,
} from "./semesterMath";

// Synthetic ids only. c1..c7 have completed profiles.
const c = (n: number) => `usr_c${n}`;
const NOW = new Date("2026-12-12T12:00:00Z");
const terms = defaultTerms(new Date("2026-01-10T12:00:00Z"), NOW);
const fall = findSemester(terms, "fall-2026")!;
const summer = findSemester(terms, "summer-2026")!;
const spring = findSemester(terms, "spring-2026")!;
const nextTerm = findSemester(terms, "spring-2027")!;

const inputs: SemesterInputs = {
  students: [
    { id: "usr_s1", createdAt: "2026-06-10T15:00:00Z" }, // summer
    { id: "usr_s2", createdAt: "2026-08-15T15:00:00Z" },
    { id: "usr_s3", createdAt: "2026-09-01T15:00:00Z" },
    { id: "usr_s4", createdAt: "2026-10-01T15:00:00Z" },
    // 11pm on Dec 31 in Austin: still fall.
    { id: "usr_s5", createdAt: "2027-01-01T05:00:00Z" },
    // Midnight on Jan 1 in Austin: spring.
    { id: "usr_s6", createdAt: "2027-01-01T06:00:00Z" },
  ],
  completed: [
    { userId: c(1), completedAt: "2026-06-12T15:00:00Z" }, // summer
    { userId: c(2), completedAt: "2026-08-20T15:00:00Z" },
    { userId: c(3), completedAt: "2026-09-05T15:00:00Z" },
    { userId: c(4), completedAt: "2026-10-02T15:00:00Z" },
    { userId: c(5), completedAt: "2026-10-03T15:00:00Z" },
    { userId: c(6), completedAt: "2026-10-04T15:00:00Z" },
    { userId: c(7), completedAt: "2026-11-01T15:00:00Z" },
  ],
  profiles: [
    { userId: c(1), college: "mccombs_business", isTechnical: false },
    { userId: c(2), college: "natural_sciences", isTechnical: true },
    { userId: c(3), college: "mccombs_business", isTechnical: false },
    { userId: c(4), college: "mccombs_business", isTechnical: true },
    { userId: c(5), college: "natural_sciences", isTechnical: true },
    { userId: c(6), college: "school_of_design", isTechnical: false },
    { userId: c(7), college: null, isTechnical: null },
  ],
  intents: [
    // c2 and c3 match in fall (formed at the second click, Sep 12).
    { fromId: c(2), toId: c(3), createdAt: "2026-09-10T15:00:00Z" },
    { fromId: c(3), toId: c(2), createdAt: "2026-09-12T15:00:00Z" },
    // One-sided.
    { fromId: c(4), toId: c(5), createdAt: "2026-10-10T15:00:00Z" },
    // c5 and c6: first click in summer, second in fall. Matches in fall.
    { fromId: c(5), toId: c(6), createdAt: "2026-07-15T15:00:00Z" },
    { fromId: c(6), toId: c(5), createdAt: "2026-08-10T15:00:00Z" },
    // One-sided, summer.
    { fromId: c(1), toId: c(2), createdAt: "2026-07-01T15:00:00Z" },
  ],
  links: [
    { aId: c(1), bId: c(7), createdAt: "2026-11-05T15:00:00Z" },
    // Already matched in fall (Sep 12): counts once, not again on Oct 20.
    { aId: c(2), bId: c(3), createdAt: "2026-10-20T15:00:00Z" },
    // One side has no completed profile: ignored.
    { aId: "usr_x9", bId: c(2), createdAt: "2026-10-21T15:00:00Z" },
  ],
  conversations: [
    { userIds: [c(2), c(3)], firstMessageAt: "2026-09-13T15:00:00Z" },
    { userIds: [c(4), c(5)], firstMessageAt: "2026-07-20T15:00:00Z" }, // summer
    { userIds: [c(6), c(7)], firstMessageAt: "2026-12-01T15:00:00Z" },
  ],
  messages: [
    { senderId: c(2), createdAt: "2026-09-13T15:00:00Z" },
    { senderId: c(3), createdAt: "2026-09-13T16:00:00Z" },
    { senderId: c(6), createdAt: "2026-12-01T15:00:00Z" },
    { senderId: c(4), createdAt: "2026-07-20T15:00:00Z" }, // summer
    { senderId: null, createdAt: "2026-09-14T15:00:00Z" },
    { senderId: "usr_stranger", createdAt: "2026-09-14T15:00:00Z" },
  ],
  meetups: [
    {
      proposerId: c(2),
      recipientId: c(3),
      status: "accepted",
      createdAt: "2026-09-20T15:00:00Z",
      respondedAt: "2026-09-21T15:00:00Z",
      locationName: "Synthetic Union",
    },
    {
      proposerId: c(4),
      recipientId: c(5),
      status: "declined",
      createdAt: "2026-10-10T15:00:00Z",
      respondedAt: "2026-10-11T15:00:00Z",
      locationName: "Synthetic Union",
    },
    {
      proposerId: c(6),
      recipientId: c(7),
      status: "proposed",
      createdAt: "2026-12-02T15:00:00Z",
      respondedAt: null,
      locationName: "Synthetic Plaza",
    },
    {
      proposerId: c(2),
      recipientId: c(4),
      status: "accepted",
      createdAt: "2026-10-15T15:00:00Z",
      respondedAt: "2026-10-16T15:00:00Z",
      locationName: "Synthetic Plaza",
    },
    {
      proposerId: c(1),
      recipientId: c(2),
      status: "accepted",
      createdAt: "2026-07-01T15:00:00Z", // summer
      respondedAt: "2026-07-02T15:00:00Z",
      locationName: "Synthetic Union",
    },
  ],
};

describe("computeMetrics for Fall 2026", () => {
  const m = computeMetrics(inputs, fall);

  it("counts signups inside the semester, in Austin time", () => {
    // s2..s5. s1 is summer; s6 is midnight Jan 1 in Austin, so spring.
    expect(m.signups).toBe(4);
  });

  it("counts profiles completed this semester and the cohort at its end", () => {
    expect(m.completedProfiles).toBe(6);
    expect(m.cohortSize).toBe(7);
  });

  it("counts interest sent", () => {
    expect(m.interestSent).toBe(4);
  });

  it("counts a match when the second interest lands, once per pair", () => {
    // c2+c3 (Sep 12), c5+c6 (Aug 10), c1+c7 (link, Nov 5). The c2+c3 link
    // on Oct 20 does not count again, and the link with usr_x9 is ignored.
    expect(m.mutualMatches).toBe(3);
  });

  it("counts conversations by their first message", () => {
    expect(m.conversations).toBe(2);
  });

  it("counts activity across interest, messages and meetups", () => {
    // Interest: c2 c3 c4 c6. Messages: c2 c3 c6. Proposers: c2 c4 c6.
    // Answered a meetup: c3 c5 c4. Union: c2 c3 c4 c5 c6.
    expect(m.activeUsers).toBe(5);
  });

  it("counts meetups by what happened to them", () => {
    expect(m.meetups).toEqual({
      proposed: 4,
      confirmed: 2,
      declined: 1,
      pending: 1,
      acceptanceRate: 2 / 3,
    });
  });
});

describe("computeMetrics for Summer 2026", () => {
  const m = computeMetrics(inputs, summer);

  it("keeps summer activity out of fall and the reverse", () => {
    expect(m.signups).toBe(1);
    expect(m.completedProfiles).toBe(1);
    expect(m.cohortSize).toBe(1);
    expect(m.interestSent).toBe(2);
    // The c5+c6 pair's first click was in summer, but it matched in fall.
    expect(m.mutualMatches).toBe(0);
    expect(m.conversations).toBe(1);
    expect(m.meetups).toEqual({
      proposed: 1,
      confirmed: 1,
      declined: 0,
      pending: 0,
      acceptanceRate: 1,
    });
  });
});

describe("a semester with nothing in it", () => {
  it("reports no activity and no acceptance rate", () => {
    const m = computeMetrics(inputs, spring);
    expect(hasActivity(m)).toBe(false);
    expect(m.meetups.acceptanceRate).toBeNull();
  });

  it("copes with no data at all", () => {
    const empty: SemesterInputs = {
      students: [],
      completed: [],
      profiles: [],
      intents: [],
      links: [],
      conversations: [],
      messages: [],
      meetups: [],
    };
    const report = buildSemesterReport(empty, fall, null, null, NOW);
    expect(report.hasData).toBe(false);
    expect(report.schools).toEqual([]);
    expect(report.topLocations).toEqual([]);
    expect(report.funnel.every((s) => s.count === 0)).toBe(true);
  });
});

describe("buildSemesterReport", () => {
  const report = buildSemesterReport(inputs, fall, summer, nextTerm, NOW);

  it("describes the semester and whether it is still running", () => {
    expect(report.semester.id).toBe("fall-2026");
    expect(report.hasData).toBe(true);
    expect(report.inProgress).toBe(true);
    expect(report.generatedAt).toBe(NOW.toISOString());
    const done = buildSemesterReport(inputs, summer, spring, fall, NOW);
    expect(done.inProgress).toBe(false);
  });

  it("names the next semester, or none when the school has no later term", () => {
    expect(report.next).toEqual({
      id: "spring-2027",
      label: "Spring 2027",
      startsAt: "2027-01-01T06:00:00.000Z",
    });
    expect(buildSemesterReport(inputs, fall, summer, null, NOW).next).toBeNull();
  });

  it("includes last semester's numbers when they exist", () => {
    expect(report.previous?.id).toBe("summer-2026");
    expect(report.previous?.metrics.signups).toBe(1);
  });

  it("leaves out last semester when it had no data", () => {
    const r = buildSemesterReport(inputs, summer, spring, fall, NOW);
    expect(r.previous).toBeNull();
  });

  it("leaves out last semester for a school's first term", () => {
    expect(buildSemesterReport(inputs, fall, null, null, NOW).previous).toBeNull();
  });

  it("builds the funnel as distinct students per step", () => {
    expect(report.funnel.map((s) => [s.key, s.count])).toEqual([
      ["signed_up", 4],
      ["completed_profile", 6],
      ["sent_interest", 4],
      ["matched", 6],
      ["conversation", 4],
      ["proposed_meetup", 3],
      ["confirmed_meetup", 3],
    ]);
  });

  it("groups founders by school, largest first, ties by name", () => {
    expect(report.schools.map((s) => [s.label, s.count])).toEqual([
      ["McCombs Business", 2],
      ["Natural Sciences", 2],
      ["Not specified", 1],
      ["School Of Design", 1],
    ]);
  });

  it("splits technical and non-technical, with unknown kept apart", () => {
    // c2 c4 c5 technical; c3 c6 not; c7 unknown. c1 completed in summer.
    expect(report.technical).toEqual({
      technical: 3,
      nonTechnical: 2,
      unknown: 1,
    });
  });

  it("ranks campus spots by confirmed meetups, then proposals, then name", () => {
    expect(report.topLocations).toEqual([
      { name: "Synthetic Plaza", proposed: 2, confirmed: 1 },
      { name: "Synthetic Union", proposed: 2, confirmed: 1 },
    ]);
  });

  it("never includes a user id anywhere in the output", () => {
    expect(JSON.stringify(report)).not.toContain("usr_");
  });
});

describe("collegeLabel", () => {
  it("uses the catalog name for UT schools", () => {
    expect(collegeLabel("cockrell_engineering")).toBe("Cockrell Engineering");
  });

  it("makes other keys readable and handles the missing case", () => {
    expect(collegeLabel("school_of_design")).toBe("School Of Design");
    expect(collegeLabel("unspecified")).toBe("Not specified");
  });
});
