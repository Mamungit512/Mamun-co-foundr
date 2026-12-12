import { describe, expect, it } from "vitest";
import {
  hasActivity,
  UNSPECIFIED_COLLEGE,
  type SemesterMetrics,
  type SemesterReport,
} from "./semesterMath";
import { buildSemesterStory, type StoryOptions } from "./semesterStory";
import { UT_ROADMAP } from "./semesterStoryCopy";

const OPTIONS: StoryOptions = { orgName: "UT", roadmap: UT_ROADMAP };

const BASE_METRICS: SemesterMetrics = {
  signups: 120,
  completedProfiles: 86,
  cohortSize: 240,
  activeUsers: 70,
  interestSent: 410,
  mutualMatches: 37,
  conversations: 29,
  meetups: {
    proposed: 22,
    confirmed: 14,
    declined: 6,
    pending: 2,
    acceptanceRate: 14 / 20,
  },
};

function makeReport(
  over: Partial<Omit<SemesterReport, "metrics">> & {
    metrics?: Partial<SemesterMetrics>;
    meetups?: Partial<SemesterMetrics["meetups"]>;
  } = {},
): SemesterReport {
  const { metrics, meetups, ...rest } = over;
  const merged: SemesterMetrics = {
    ...BASE_METRICS,
    ...metrics,
    meetups: { ...BASE_METRICS.meetups, ...meetups },
  };
  return {
    semester: {
      id: "fall-2026",
      label: "Fall 2026",
      startsAt: "2026-08-01T05:00:00.000Z",
      endsAt: "2027-01-01T06:00:00.000Z",
      status: "estimated",
    },
    generatedAt: "2026-12-12T12:00:00.000Z",
    inProgress: true,
    hasData: hasActivity(merged),
    metrics: merged,
    previous: null,
    next: {
      id: "spring-2027",
      label: "Spring 2027",
      startsAt: "2027-01-01T06:00:00.000Z",
    },
    funnel: [],
    schools: [
      { key: "mccombs_business", label: "McCombs Business", count: 30 },
      { key: "natural_sciences", label: "Natural Sciences", count: 25 },
      { key: "cockrell_engineering", label: "Cockrell Engineering", count: 15 },
      { key: UNSPECIFIED_COLLEGE, label: "Not specified", count: 6 },
      { key: "school_of_design", label: "School Of Design", count: 3 },
    ],
    technical: { technical: 50, nonTechnical: 30, unknown: 6 },
    topLocations: [
      { name: "Synthetic Plaza", proposed: 9, confirmed: 6 },
      { name: "Synthetic Union", proposed: 8, confirmed: 5 },
      { name: "Synthetic Library", proposed: 5, confirmed: 3 },
      { name: "Synthetic Garden", proposed: 0, confirmed: 0 },
    ],
    ...rest,
  };
}

const sentences = (r: SemesterReport, o: StoryOptions = OPTIONS) =>
  buildSemesterStory(r, o)!.sections.flatMap((s) => s.sentences);
const section = (r: SemesterReport, key: string) =>
  buildSemesterStory(r, OPTIONS)!.sections.find((s) => s.key === key);

describe("the full story", () => {
  it("reads as five short paragraphs filled in from the totals", () => {
    const story = buildSemesterStory(makeReport(), OPTIONS)!;
    expect(story.title).toBe("Fall 2026 on UT co-foundr");
    expect(story.sections.map((s) => [s.heading, s.sentences])).toEqual([
      [
        "Who showed up",
        [
          "120 UT students signed up for UT co-foundr in Fall 2026, and 86 finished a founder profile.",
          "The cohort now stands at 240 founders.",
        ],
      ],
      [
        "Who connected",
        [
          "Students sent interest to each other 410 times.",
          "37 pairs matched with each other.",
          "29 conversations got started.",
        ],
      ],
      [
        "Who met",
        [
          "Students proposed 22 campus meetups, and 14 were confirmed.",
          "70% of the meetups that got an answer were accepted.",
          "The most-used campus spots were Synthetic Plaza, Synthetic Union, and Synthetic Library.",
        ],
      ],
      [
        "Who's building",
        [
          "The largest groups of founders came from McCombs Business, Natural Sciences, and Cockrell Engineering.",
          "Of the founders who finished a profile in Fall 2026, 50 are technical and 30 are non-technical.",
        ],
      ],
      [
        "What's next",
        [
          "In Spring 2027, UT co-foundr is adding Workspace Collaboration and faculty check-ins.",
        ],
      ],
    ]);
  });

  it("returns nothing for a semester with no activity", () => {
    const empty = makeReport({
      metrics: {
        signups: 0,
        completedProfiles: 0,
        cohortSize: 0,
        activeUsers: 0,
        interestSent: 0,
        mutualMatches: 0,
        conversations: 0,
      },
      meetups: { proposed: 0, confirmed: 0, declined: 0, pending: 0, acceptanceRate: null },
    });
    expect(empty.hasData).toBe(false);
    expect(buildSemesterStory(empty, OPTIONS)).toBeNull();
  });

  it("puts thousands separators in large numbers", () => {
    const text = sentences(makeReport({ metrics: { interestSent: 1204 } }));
    expect(text).toContain("Students sent interest to each other 1,204 times.");
  });

  it("uses the school's name and the semester's name throughout", () => {
    const text = sentences(
      makeReport({
        semester: {
          id: "spring-2027",
          label: "Spring 2027",
          startsAt: "2027-01-01T06:00:00.000Z",
          endsAt: "2027-06-01T05:00:00.000Z",
          status: "estimated",
        },
        next: null,
      }),
      { orgName: "Rice", roadmap: [] },
    );
    expect(text[0]).toBe(
      "120 Rice students signed up for Rice co-foundr in Spring 2027, and 86 finished a founder profile.",
    );
  });
});

describe("leaving a sentence out when its numbers are zero", () => {
  it("drops the sign-up clause when nobody signed up", () => {
    const r = makeReport({ metrics: { signups: 0 } });
    expect(sentences(r)[0]).toBe(
      "86 UT students finished a founder profile in Fall 2026.",
    );
  });

  it("drops the profile clause when nobody finished one", () => {
    const r = makeReport({ metrics: { completedProfiles: 0 } });
    expect(sentences(r)[0]).toBe(
      "120 UT students signed up for UT co-foundr in Fall 2026.",
    );
  });

  it("drops each connection sentence on its own", () => {
    const r = makeReport({
      metrics: { interestSent: 0, mutualMatches: 0, conversations: 5 },
    });
    expect(section(r, "connected")!.sentences).toEqual([
      "5 conversations got started.",
    ]);
  });

  it("drops a whole paragraph when it has nothing to say", () => {
    const r = makeReport({
      metrics: { interestSent: 0, mutualMatches: 0, conversations: 0 },
    });
    expect(section(r, "connected")).toBeUndefined();
  });

  it("says proposed only when nothing was confirmed", () => {
    const r = makeReport({
      meetups: { proposed: 22, confirmed: 0, declined: 20, acceptanceRate: 0 },
    });
    expect(section(r, "met")!.sentences[0]).toBe(
      "Students proposed 22 campus meetups.",
    );
  });
});

describe("small counts", () => {
  it("never prints a number from 1 to 4", () => {
    const r = makeReport({
      metrics: {
        signups: 3,
        completedProfiles: 2,
        cohortSize: 4,
        interestSent: 1,
        mutualMatches: 2,
        conversations: 4,
      },
    });
    expect(section(r, "showedUp")!.sentences).toEqual([
      "fewer than 5 UT students signed up for UT co-foundr in Fall 2026, and fewer than 5 finished a founder profile.",
      "The cohort now stands at fewer than 5 founders.",
    ]);
    expect(section(r, "connected")!.sentences).toEqual([
      "Students sent interest to each other fewer than 5 times.",
      "fewer than 5 pairs matched with each other.",
      "fewer than 5 conversations got started.",
    ]);
  });

  it("keeps campus spots and the rate out when there are only a few meetups", () => {
    const r = makeReport({
      meetups: { proposed: 3, confirmed: 2, declined: 1, acceptanceRate: 2 / 3 },
    });
    expect(section(r, "met")!.sentences).toEqual([
      "Students proposed fewer than 5 campus meetups, and fewer than 5 were confirmed.",
    ]);
  });

  it("keeps the rate out when a few were confirmed, so 3 of 23 is not given away", () => {
    const r = makeReport({
      meetups: { proposed: 40, confirmed: 3, declined: 20, acceptanceRate: 3 / 23 },
    });
    const met = section(r, "met")!.sentences;
    expect(met.some((s) => s.includes("%"))).toBe(false);
    // Spots are still safe to name: the total is large.
    expect(met.some((s) => s.includes("most-used campus spots"))).toBe(true);
  });

  it("keeps the rate out when a few were declined", () => {
    const r = makeReport({
      meetups: { proposed: 40, confirmed: 30, declined: 2, acceptanceRate: 30 / 32 },
    });
    expect(section(r, "met")!.sentences.some((s) => s.includes("%"))).toBe(false);
  });

  it("shows a rate of 100% when there are no declines at all", () => {
    const r = makeReport({
      meetups: { proposed: 12, confirmed: 12, declined: 0, pending: 0, acceptanceRate: 1 },
    });
    expect(section(r, "met")!.sentences).toContain(
      "100% of the meetups that got an answer were accepted.",
    );
  });

  it("never names a school with only a few founders, or the unspecified group", () => {
    const text = sentences(makeReport()).join(" ");
    expect(text).not.toContain("School Of Design");
    expect(text).not.toContain("Not specified");
  });

  it("leaves schools out when none has enough founders", () => {
    const r = makeReport({
      schools: [
        { key: "school_of_design", label: "School Of Design", count: 3 },
        { key: UNSPECIFIED_COLLEGE, label: "Not specified", count: 40 },
      ],
    });
    expect(section(r, "building")!.sentences).toHaveLength(1);
    expect(section(r, "building")!.sentences[0]).toMatch(/technical/);
  });

  it("names a single school with the singular wording", () => {
    const r = makeReport({
      schools: [{ key: "mccombs_business", label: "McCombs Business", count: 12 }],
    });
    expect(section(r, "building")!.sentences[0]).toBe(
      "The largest group of founders came from McCombs Business.",
    );
  });

  it("names two schools with 'and'", () => {
    const r = makeReport({
      schools: [
        { key: "mccombs_business", label: "McCombs Business", count: 12 },
        { key: "natural_sciences", label: "Natural Sciences", count: 9 },
      ],
    });
    expect(section(r, "building")!.sentences[0]).toBe(
      "The largest groups of founders came from McCombs Business and Natural Sciences.",
    );
  });

  it("hides a small technical or non-technical count and leaves out the pair when both are zero", () => {
    const some = makeReport({
      technical: { technical: 50, nonTechnical: 2, unknown: 0 },
    });
    expect(section(some, "building")!.sentences[1]).toBe(
      "Of the founders who finished a profile in Fall 2026, 50 are technical and fewer than 5 are non-technical.",
    );
    const none = makeReport({
      technical: { technical: 0, nonTechnical: 0, unknown: 9 },
    });
    expect(section(none, "building")!.sentences).toHaveLength(1);
  });

  it("names a single campus spot with the singular wording", () => {
    const r = makeReport({
      topLocations: [{ name: "Synthetic Plaza", proposed: 9, confirmed: 6 }],
    });
    expect(section(r, "met")!.sentences.at(-1)).toBe(
      "The most-used campus spot was Synthetic Plaza.",
    );
  });
});

describe("a semester that has ended", () => {
  it("talks about the cohort in the past tense", () => {
    const r = makeReport({ inProgress: false });
    expect(section(r, "showedUp")!.sentences[1]).toBe(
      "The cohort closed out Fall 2026 at 240 founders.",
    );
  });
});

describe("what's next", () => {
  it("is left out with no next semester", () => {
    expect(section(makeReport({ next: null }), "next")).toBeUndefined();
  });

  it("is left out with no roadmap", () => {
    const story = buildSemesterStory(makeReport(), { orgName: "UT", roadmap: [] })!;
    expect(story.sections.find((s) => s.key === "next")).toBeUndefined();
  });

  it("is left out once the next semester has already started", () => {
    // A Summer 2026 report, built after Fall 2026 began: "is adding" would
    // describe something that is already over.
    const r = makeReport({
      inProgress: false,
      next: {
        id: "fall-2026",
        label: "Fall 2026",
        startsAt: "2026-08-01T05:00:00.000Z",
      },
    });
    expect(section(r, "next")).toBeUndefined();
  });

  it("joins a longer roadmap with commas", () => {
    const story = buildSemesterStory(makeReport(), {
      orgName: "UT",
      roadmap: ["Workspace Collaboration", "faculty check-ins", "alumni mentors"],
    })!;
    expect(story.sections.at(-1)!.sentences[0]).toBe(
      "In Spring 2027, UT co-foundr is adding Workspace Collaboration, faculty check-ins, and alumni mentors.",
    );
  });
});

// ---------------------------------------------------------------------------
// Every number in the story comes from the report.
// ---------------------------------------------------------------------------

// A small seeded generator, so a failure can be reproduced.
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function randomReport(rand: () => number): SemesterReport {
  const count = () => {
    const roll = rand();
    if (roll < 0.2) return 0;
    if (roll < 0.45) return 1 + Math.floor(rand() * 4); // 1 to 4
    if (roll < 0.85) return 5 + Math.floor(rand() * 60);
    return 1000 + Math.floor(rand() * 9000);
  };
  const confirmed = count();
  const declined = count();
  const pending = count();
  const answered = confirmed + declined;
  const meetups = {
    proposed: confirmed + declined + pending,
    confirmed,
    declined,
    pending,
    acceptanceRate: answered > 0 ? confirmed / answered : null,
  };
  const metrics: SemesterMetrics = {
    signups: count(),
    completedProfiles: count(),
    cohortSize: count(),
    activeUsers: count(),
    interestSent: count(),
    mutualMatches: count(),
    conversations: count(),
    meetups,
  };
  const names = ["Alpha", "Beta", "Gamma", "Delta", "Epsilon"];
  return makeReport({
    metrics,
    meetups,
    inProgress: rand() < 0.5,
    next: rand() < 0.7 ? makeReport().next : null,
    schools: names
      .map((n) => ({ key: n.toLowerCase(), label: `${n} School`, count: count() }))
      .concat([{ key: UNSPECIFIED_COLLEGE, label: "Not specified", count: count() }])
      .filter((s) => s.count > 0)
      .sort((a, b) => b.count - a.count),
    technical: { technical: count(), nonTechnical: count(), unknown: count() },
    topLocations: names.slice(0, 1 + Math.floor(rand() * 4)).map((n) => ({
      name: `${n} Spot`,
      proposed: count(),
      confirmed: count(),
    })),
  });
}

function allCounts(r: SemesterReport): Set<number> {
  const m = r.metrics;
  const values = [
    0,
    m.signups,
    m.completedProfiles,
    m.cohortSize,
    m.activeUsers,
    m.interestSent,
    m.mutualMatches,
    m.conversations,
    m.meetups.proposed,
    m.meetups.confirmed,
    m.meetups.declined,
    m.meetups.pending,
    r.technical.technical,
    r.technical.nonTechnical,
    r.technical.unknown,
    ...r.schools.map((s) => s.count),
    ...r.topLocations.flatMap((l) => [l.proposed, l.confirmed]),
  ];
  return new Set(values);
}

describe("every number in the story comes from the report", () => {
  it("holds across 300 varied reports", () => {
    const rand = rng(20261220);
    let stories = 0;
    for (let i = 0; i < 300; i++) {
      const report = randomReport(rand);
      const story = buildSemesterStory(report, OPTIONS);
      if (!report.hasData) {
        expect(story).toBeNull();
        continue;
      }
      stories += 1;
      let text = story!.sections.flatMap((s) => s.sentences).join(" ");
      const title = story!.title;

      // Dashes read as machine-written and the copy rules forbid them.
      expect(text + title).not.toMatch(/[–—]|\s-\s/);
      expect(text + title).not.toMatch(/NaN|undefined|null|Infinity/);

      // Take out the words that carry digits but are not data.
      for (const label of [report.semester.label, report.next?.label ?? ""]) {
        if (label) text = text.split(label).join("");
      }
      text = text.split("fewer than 5").join("");

      // Percentages: exactly the one rate, rounded.
      const percents = [...text.matchAll(/(\d+)%/g)].map((m) => Number(m[1]));
      for (const p of percents) {
        expect(p).toBe(Math.round(report.metrics.meetups.acceptanceRate! * 100));
      }
      text = text.replace(/\d+%/g, "");

      const allowed = allCounts(report);
      for (const raw of text.match(/\d[\d,]*/g) ?? []) {
        const n = Number(raw.replace(/,/g, ""));
        expect(allowed.has(n), `${n} is not in the report (seed run ${i})`).toBe(true);
        // A number from 1 to 4 means a small count slipped through.
        expect(n >= 1 && n <= 4, `small count ${n} leaked (seed run ${i})`).toBe(false);
      }
    }
    // The sweep must actually exercise stories, not skip them all.
    expect(stories).toBeGreaterThan(200);
  });
});
