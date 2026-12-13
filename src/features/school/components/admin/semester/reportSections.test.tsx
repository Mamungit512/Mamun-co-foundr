import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { buildSemesterStory } from "@/features/school/services/reports/semesterStory";
import type { SemesterReport } from "@/features/school/services/reports/semesterMath";
import {
  allCounts,
  makeReport,
  randomReport,
  rng,
} from "@/features/school/services/reports/testFixtures";
import ReportView from "./ReportView";

const render = (report: SemesterReport, onViewRoster?: () => void) =>
  renderToStaticMarkup(
    <ReportView
      report={report}
      story={buildSemesterStory(report, { orgName: "UT", roadmap: [] })}
      logoUrl="/orgs/ut/logo.svg"
      logoAlt="University of Texas"
      onViewRoster={onViewRoster}
    />,
  );

const text = (html: string) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

const withPrevious = (report: SemesterReport): SemesterReport => ({
  ...report,
  previous: {
    id: "summer-2026",
    label: "Summer 2026",
    metrics: {
      ...report.metrics,
      signups: 100,
      completedProfiles: 90,
      activeUsers: 70,
      mutualMatches: 40,
      meetups: { ...report.metrics.meetups, proposed: 22 },
    },
  },
});

describe("headline numbers", () => {
  const html = render(makeReport());
  const plain = text(html);

  it("shows the five headline figures", () => {
    for (const label of [
      "Signups",
      "Profiles completed",
      "Active users",
      "Mutual matches",
      "Meetups proposed",
    ]) {
      expect(plain).toContain(label);
    }
    expect(plain).toContain("120");
    expect(plain).toContain("86");
    expect(plain).toContain("70");
    expect(plain).toContain("37");
    expect(plain).toContain("22");
  });

  it("breaks meetups into confirmed and declined", () => {
    expect(plain).toContain("14 confirmed · 6 declined");
  });

  it("shows no comparison when there is no last semester", () => {
    expect(plain).not.toMatch(/\b(Up|Down) \d/);
    expect(plain).not.toContain("No change vs");
  });

  it("shows how each number moved since last semester", () => {
    const moved = text(render(withPrevious(makeReport())));
    expect(moved).toContain("Up 20 vs Summer 2026"); // signups 120 vs 100
    expect(moved).toContain("Down 4 vs Summer 2026"); // completed 86 vs 90
    expect(moved).toContain("No change vs Summer 2026"); // active 70 vs 70
    expect(moved).toContain("Down 3 vs Summer 2026"); // matches 37 vs 40
  });

  it("describes a change in words, not just a coloured arrow", () => {
    const moved = render(withPrevious(makeReport()));
    expect(moved).toContain('aria-hidden="true" class="mr-1.5">▲');
    expect(text(moved)).toContain("Up 20 vs Summer 2026");
  });

  it("hides a small count and its comparison", () => {
    const small = text(
      render(
        withPrevious(
          makeReport({ metrics: { signups: 3, activeUsers: 2 } }),
        ),
      ),
    );
    expect(small).toContain("fewer than 5");
    expect(small).not.toContain("Up 97");
    // What is left from 1 to 4 can only be a date or a change between two big
    // numbers ("Down 4 vs Summer 2026"), never a count of students.
    const counts = small
      .replace(/[A-Z][a-z]{2} \d{1,2}, \d{4}/g, "")
      .replace(/(Up|Down) [\d,]+ vs [A-Z][a-z]+ \d{4}/g, "");
    expect(counts).not.toMatch(/\b[1-4]\b/);
  });
});

describe("funnel", () => {
  const plain = text(render(makeReport()));

  it("lists each step with its count", () => {
    expect(plain).toContain("From signup to meetup");
    for (const step of [
      "Signed up 120",
      "Completed a profile 86",
      "Sent interest 64",
      "Matched 52",
      "Started a conversation 40",
      "Proposed a meetup 18",
      "Confirmed a meetup 14",
    ]) {
      expect(plain).toContain(step);
    }
  });

  it("explains that a returning student can appear in a later step", () => {
    expect(plain).toContain("Students who joined earlier can appear in later steps");
  });

  it("draws the longest bar full width and the rest in proportion", () => {
    const widths = [...render(makeReport()).matchAll(/width:(\d+)%/g)].map((m) => Number(m[1]));
    expect(widths).toContain(100);
    expect(widths).toContain(Math.round((86 / 120) * 100));
  });

  it("draws the same sliver for any small count", () => {
    const widthFor = (n: number) => {
      const r = makeReport({
        funnel: [
          { key: "a", label: "Big step", count: 100 },
          { key: "b", label: "Small step", count: n },
        ],
        schools: [],
      });
      return [...render(r).matchAll(/width:(\d+)%/g)].map((m) => Number(m[1]));
    };
    expect(widthFor(1)).toEqual(widthFor(4));
    expect(widthFor(2)).toContain(4);
    expect(text(render(makeReport({ funnel: [{ key: "b", label: "Small step", count: 3 }] })))).toContain(
      "Small step fewer than 5",
    );
  });
});

describe("founders by school and technical mix", () => {
  const plain = text(render(makeReport()));

  it("lists schools with their counts, small ones as 'fewer than 5'", () => {
    expect(plain).toContain("Founders by school");
    expect(plain).toContain("McCombs Business 30");
    expect(plain).toContain("Natural Sciences 25");
    expect(plain).toContain("School Of Design fewer than 5");
  });

  it("shows the technical split, with not-stated kept apart", () => {
    expect(plain).toContain("Technical mix");
    expect(plain).toContain("Technical 50");
    expect(plain).toContain("Non-technical 30");
    expect(plain).toContain("Not stated 6");
  });

  it("says so when no profiles were completed", () => {
    const none = text(
      render(
        makeReport({
          schools: [],
          technical: { technical: 0, nonTechnical: 0, unknown: 0 },
        }),
      ),
    );
    expect(none).toContain("No profiles were completed in Fall 2026.");
  });
});

describe("campus meetups", () => {
  it("shows the outcomes, the rate and the most-used spots", () => {
    const plain = text(render(makeReport()));
    expect(plain).toContain("Campus meetups");
    expect(plain).toContain("Proposed 22");
    expect(plain).toContain("Confirmed 14");
    expect(plain).toContain("Declined 6");
    // 2 waiting is a small count, so it is not shown as a number.
    expect(plain).toContain("Waiting for an answer fewer than 5");
    expect(plain).toContain("70% of the meetups that got an answer were accepted.");
    expect(plain).toContain("Synthetic Plaza 9 6");
    expect(plain).toContain("Synthetic Union 8 5");
  });

  it("shows the waiting count once it is big enough to show", () => {
    const plain = text(
      render(makeReport({ meetups: { proposed: 40, confirmed: 20, declined: 10, pending: 10 } })),
    );
    expect(plain).toContain("Waiting for an answer 10");
  });

  it("keeps spots and the rate out when there are only a few meetups", () => {
    const plain = text(
      render(
        makeReport({
          metrics: {},
          meetups: { proposed: 3, confirmed: 2, declined: 1, pending: 0, acceptanceRate: 2 / 3 },
        }),
      ),
    );
    expect(plain).toContain("Proposed fewer than 5");
    expect(plain).not.toContain("Synthetic Plaza");
    expect(plain).not.toContain("%");
    expect(plain).toContain("not enough answered meetups yet");
    expect(plain).toContain("Campus spots are listed once there are at least 5 meetups.");
  });

  it("says so when no meetups were proposed", () => {
    const plain = text(
      render(
        makeReport({
          meetups: { proposed: 0, confirmed: 0, declined: 0, pending: 0, acceptanceRate: null },
          topLocations: [],
        }),
      ),
    );
    expect(plain).toContain("No meetups were proposed in Fall 2026.");
    expect(plain).not.toContain("Waiting for an answer");
  });
});

describe("link to student profiles", () => {
  it("is offered when the Roster can be opened, and hidden from print", () => {
    const html = render(makeReport(), () => {});
    expect(text(html)).toContain("Open the Roster");
    expect(html).toContain("print:hidden");
  });

  it("is left out when there is nowhere to send the admin", () => {
    expect(text(render(makeReport()))).not.toContain("Open the Roster");
  });
});

describe("printing", () => {
  const html = render(makeReport(), () => {});

  it("keeps its colours, so the bars and logo disc survive a PDF", () => {
    expect(html).toContain("print:[print-color-adjust:exact]");
    expect(html).toContain("print:[-webkit-print-color-adjust:exact]");
  });

  it("never splits a block across two pages", () => {
    const blocks = html.match(/class="[^"]*\breport-block\b[^"]*"/g) ?? [];
    expect(blocks.length).toBeGreaterThan(5);
    for (const block of blocks) {
      expect(block).toContain("print:break-inside-avoid");
    }
  });

  it("carries the class the print page rules are keyed on", () => {
    expect(html).toContain('class="semester-report ');
  });
});

describe("a semester with no activity", () => {
  it("shows the empty state and none of the sections", () => {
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
    const plain = text(render(empty, () => {}));
    expect(plain).toContain("No activity in Fall 2026 yet");
    for (const gone of ["Signups", "From signup to meetup", "Founders by school", "Campus meetups", "Open the Roster"]) {
      expect(plain).not.toContain(gone);
    }
  });
});

describe("what the page shows across 300 varied reports", () => {
  it("never prints a small count, and only prints numbers from the report", () => {
    const rand = rng(20261220);
    let rendered = 0;
    for (let i = 0; i < 300; i++) {
      const report = randomReport(rand);
      if (!report.hasData) continue;
      rendered += 1;

      let plain = text(render(report, () => {}));
      // Dashes read as machine-written and the copy rules forbid them.
      expect(plain).not.toMatch(/[–—]/);

      // Strip what carries digits but is not a count.
      for (const label of [report.semester.label, report.next?.label ?? ""]) {
        if (label) plain = plain.split(label).join("");
      }
      plain = plain
        .replace(/[A-Z][a-z]{2} \d{1,2}, \d{4}/g, "")
        .replace(/fewer than 5/gi, "")
        .split("at least 5 meetups").join("")
        .replace(/\d+%/g, "");

      const allowed = allCounts(report);
      for (const raw of plain.match(/\d[\d,]*/g) ?? []) {
        const n = Number(raw.replace(/,/g, ""));
        expect(allowed.has(n), `${n} is not in the report (run ${i})`).toBe(true);
        expect(n >= 1 && n <= 4, `small count ${n} leaked (run ${i})`).toBe(false);
      }
    }
    expect(rendered).toBeGreaterThan(200);
  });
});
