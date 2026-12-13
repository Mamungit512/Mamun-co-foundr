import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { SemesterMetrics, SemesterReport } from "@/features/school/services/reports/semesterMath";
import { buildSemesterStory } from "@/features/school/services/reports/semesterStory";
import GenerateButton from "./GenerateButton";
import ReportView from "./ReportView";

const buttonProps = {
  semesterLabel: "Fall 2026",
  busy: false,
  message: "Counting signups…",
  hasReport: false,
  onClick: () => {},
};
const button = (over: Partial<typeof buttonProps> & { disabled?: boolean; compact?: boolean } = {}) =>
  renderToStaticMarkup(<GenerateButton {...buttonProps} {...over} />);

describe("GenerateButton", () => {
  it("invites the admin to generate the chosen semester", () => {
    const html = button();
    expect(html).toContain('aria-label="Generate the Fall 2026 report"');
    expect(html).toContain("Generate the Fall 2026 report");
    expect(html).toContain('aria-busy="false"');
    expect(html).not.toContain("animate-spin");
  });

  it("shows a PDF icon, not the school's logo", () => {
    const html = button();
    expect(html).toContain("<svg");
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain("<img");
    expect(html).not.toContain("logo.svg");
  });

  it("shrinks beside its label once a report is on screen", () => {
    const html = button({ hasReport: true, compact: true });
    expect(html).toContain("h-12 w-12");
    expect(html).not.toContain("h-36");
    expect(html).toContain("Generate again");
    expect(html).toContain('aria-label="Rebuild the Fall 2026 report"');
    expect(html).not.toContain("<h2");
  });

  it("shows the progress message in the compact button too", () => {
    const html = button({ hasReport: true, compact: true, busy: true, message: "Matching up pairs…" });
    expect(html).toContain("Matching up pairs…");
    expect(html).toContain("motion-safe:animate-spin");
  });

  it("spins and shows the progress message while building", () => {
    const html = button({ busy: true, message: "Matching up pairs…" });
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("disabled");
    expect(html).toContain("Matching up pairs…");
    // Reduced motion keeps the ring still.
    expect(html).toContain("motion-safe:animate-spin");
  });

  it("tells screen readers about each step", () => {
    const html = button({ busy: true, message: "Writing the summary…" });
    expect(html).toMatch(/role="status"[^>]*aria-live="polite"[^>]*>Writing the summary…</);
  });

  it("offers a rebuild once a report is on screen", () => {
    expect(button({ hasReport: true })).toContain("Rebuild the Fall 2026 report");
  });

  it("cannot be tapped when disabled", () => {
    expect(button({ disabled: true })).toContain("disabled");
  });
});

const metrics: SemesterMetrics = {
  signups: 120,
  completedProfiles: 86,
  cohortSize: 240,
  activeUsers: 70,
  interestSent: 410,
  mutualMatches: 37,
  conversations: 29,
  meetups: { proposed: 22, confirmed: 14, declined: 6, pending: 2, acceptanceRate: 0.7 },
};

const report = (over: Partial<SemesterReport> = {}): SemesterReport => ({
  semester: {
    id: "fall-2026",
    label: "Fall 2026",
    startsAt: "2026-08-01T05:00:00.000Z",
    endsAt: "2027-01-01T06:00:00.000Z",
    status: "estimated",
  },
  generatedAt: "2026-12-12T12:00:00.000Z",
  inProgress: true,
  hasData: true,
  metrics,
  previous: null,
  next: null,
  funnel: [],
  schools: [],
  technical: { technical: 0, nonTechnical: 0, unknown: 0 },
  topLocations: [],
  ...over,
});

const view = (r: SemesterReport) =>
  renderToStaticMarkup(
    <ReportView
      report={r}
      story={buildSemesterStory(r, { orgName: "UT", roadmap: [] })}
      logoUrl="/orgs/ut/logo.svg"
      logoAlt="University of Texas"
    />,
  );

describe("ReportView", () => {
  it("opens with the school's logo and the story's title", () => {
    const html = view(report());
    expect(html).toContain("logo.svg");
    expect(html).toContain("Fall 2026 on UT co-foundr");
    expect(html).toContain("semester-report");
  });

  it("says exactly what was counted and whether the dates are estimates", () => {
    const html = view(report());
    expect(html).toContain("Counted Aug 1, 2026 to Dec 31, 2026");
    expect(html).toContain("Estimated dates");
    expect(html).toContain("Semester still running");
    expect(view(report({ semester: { ...report().semester, status: "confirmed" }, inProgress: false }))).toContain(
      "Confirmed dates",
    );
  });

  it("puts the actions in the header, out of the printed page", () => {
    const html = renderToStaticMarkup(
      <ReportView
        report={report()}
        story={buildSemesterStory(report(), { orgName: "UT", roadmap: [] })}
        logoUrl="/orgs/ut/logo.svg"
        logoAlt="University of Texas"
        actions={<button>Save as PDF</button>}
      />,
    );
    expect(html).toMatch(/print:hidden[^>]*><button>Save as PDF<\/button>/);
    expect(view(report())).not.toContain("Save as PDF");
  });

  it("shows the story's paragraphs with the real numbers", () => {
    const html = view(report());
    expect(html).toContain("Who showed up");
    expect(html).toContain(
      "120 UT students signed up for UT co-foundr in Fall 2026, and 86 finished a founder profile.",
    );
    expect(html).toContain("37 pairs matched with each other.");
  });

  it("stamps the day it was generated", () => {
    expect(view(report())).toContain("Generated Dec 12, 2026");
  });

  it("shows an empty state for a semester with no activity", () => {
    const empty = report({
      hasData: false,
      metrics: {
        ...metrics,
        signups: 0,
        completedProfiles: 0,
        cohortSize: 0,
        activeUsers: 0,
        interestSent: 0,
        mutualMatches: 0,
        conversations: 0,
        meetups: { proposed: 0, confirmed: 0, declined: 0, pending: 0, acceptanceRate: null },
      },
    });
    const html = view(empty);
    expect(html).toContain("No activity in Fall 2026 yet");
    expect(html).toContain("Aug 1, 2026 to Dec 31, 2026");
    expect(html).not.toContain("Who showed up");
  });

  it("uses no dashes in what it says", () => {
    const text = view(report()).replace(/<[^>]*>/g, " ");
    expect(text).not.toMatch(/[–—]/);
  });
});
