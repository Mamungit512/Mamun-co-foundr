// Builds the semester story from a report. Templates only: every sentence is
// filled in from the report's own totals, so it cannot invent a number and
// nothing leaves our system.
//
// The rules that keep it honest and private:
//   - A sentence is left out when its numbers are zero.
//   - Counts of 1 to 4 print as "fewer than 5" (see formatCount).
//   - Anything that could single out a few students is left out entirely:
//     campus spots when there are only a few meetups, schools with only a few
//     founders, and the acceptance rate when its outcomes are few.

import { formatCount, isSmallCount } from "@/lib/smallCount";
import { STORY_COPY, type CopyContext } from "./semesterStoryCopy";
import { UNSPECIFIED_COLLEGE, type SemesterReport } from "./semesterMath";

export type StoryOptions = {
  /** The school as it reads in a sentence, e.g. "UT". */
  orgName: string;
  /** What is coming next, e.g. ["Workspace Collaboration", "faculty check-ins"]. */
  roadmap: string[];
};

export type StorySectionKey =
  | "showedUp"
  | "connected"
  | "met"
  | "building"
  | "next";

export type StorySection = {
  key: StorySectionKey;
  heading: string;
  sentences: string[];
};

export type SemesterStory = { title: string; sections: StorySection[] };

const MAX_NAMED = 3;

/** "A", "A and B", "A, B, and C". */
function joinList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

const present = (sentences: (string | null)[]) =>
  sentences.filter((s): s is string => s !== null);

/** Null when nothing happened in the semester: show the empty state instead. */
export function buildSemesterStory(
  report: SemesterReport,
  options: StoryOptions,
): SemesterStory | null {
  if (!report.hasData) return null;

  const m = report.metrics;
  const ctx: CopyContext = {
    org: options.orgName,
    label: report.semester.label,
  };
  const C = STORY_COPY;

  // 1. Who showed up
  const signups = formatCount(m.signups);
  const completed = formatCount(m.completedProfiles);
  const cohort = formatCount(m.cohortSize);
  const showedUp = present([
    m.signups > 0 && m.completedProfiles > 0
      ? C.showedUp.signedUpAndFinished({ ...ctx, signups, completed })
      : m.signups > 0
        ? C.showedUp.signedUpOnly({ ...ctx, signups })
        : m.completedProfiles > 0
          ? C.showedUp.finishedOnly({ ...ctx, completed })
          : null,
    m.cohortSize > 0
      ? report.inProgress
        ? C.showedUp.cohortNow({ ...ctx, cohort })
        : C.showedUp.cohortEnd({ ...ctx, cohort })
      : null,
  ]);

  // 2. Who connected
  const connected = present([
    m.interestSent > 0
      ? C.connected.interest({ ...ctx, interest: formatCount(m.interestSent) })
      : null,
    m.mutualMatches > 0
      ? C.connected.matches({ ...ctx, matches: formatCount(m.mutualMatches) })
      : null,
    m.conversations > 0
      ? C.connected.conversations({
          ...ctx,
          conversations: formatCount(m.conversations),
        })
      : null,
  ]);

  // 3. Who met
  const mt = m.meetups;
  // A rate over a few answers, or with a few on either side, gives the exact
  // small count away (1 of 5 is 20%). Only state it when both sides are safe.
  const answered = mt.confirmed + mt.declined;
  const showRate =
    mt.acceptanceRate !== null &&
    !isSmallCount(answered) &&
    !isSmallCount(mt.confirmed) &&
    !isSmallCount(mt.declined);
  // A spot named in a handful of meetups points at the students who used it.
  const spots =
    mt.proposed > 0 && !isSmallCount(mt.proposed)
      ? report.topLocations.slice(0, MAX_NAMED).map((l) => l.name)
      : [];
  const met = present([
    mt.proposed > 0
      ? mt.confirmed > 0
        ? C.met.proposedAndConfirmed({
            ...ctx,
            proposed: formatCount(mt.proposed),
            confirmed: formatCount(mt.confirmed),
          })
        : C.met.proposedOnly({ ...ctx, proposed: formatCount(mt.proposed) })
      : null,
    showRate
      ? C.met.acceptance({
          ...ctx,
          percent: String(Math.round(mt.acceptanceRate! * 100)),
        })
      : null,
    spots.length === 1
      ? C.met.spotsOne({ ...ctx, spot: spots[0] })
      : spots.length > 1
        ? C.met.spotsMany({ ...ctx, spots: joinList(spots) })
        : null,
  ]);

  // 4. Who's building
  const schools = report.schools
    .filter(
      (s) =>
        s.key !== UNSPECIFIED_COLLEGE && s.count > 0 && !isSmallCount(s.count),
    )
    .slice(0, MAX_NAMED)
    .map((s) => s.label);
  const t = report.technical;
  const building = present([
    schools.length === 1
      ? C.building.schoolsOne({ ...ctx, school: schools[0] })
      : schools.length > 1
        ? C.building.schoolsMany({ ...ctx, schools: joinList(schools) })
        : null,
    t.technical + t.nonTechnical > 0
      ? C.building.technical({
          ...ctx,
          technical: formatCount(t.technical),
          nonTechnical: formatCount(t.nonTechnical),
        })
      : null,
  ]);

  // 5. What's next. Only while that semester is still ahead: for an older
  // report, "is adding" would be about something that has already happened.
  const nextIsAhead =
    report.next !== null &&
    new Date(report.next.startsAt).getTime() >
      new Date(report.generatedAt).getTime();
  const next =
    report.next && nextIsAhead && options.roadmap.length > 0
      ? [
          C.next.coming({
            ...ctx,
            next: report.next.label,
            roadmap: joinList(options.roadmap),
          }),
        ]
      : [];

  const sections: StorySection[] = [
    { key: "showedUp", heading: C.headings.showedUp, sentences: showedUp },
    { key: "connected", heading: C.headings.connected, sentences: connected },
    { key: "met", heading: C.headings.met, sentences: met },
    { key: "building", heading: C.headings.building, sentences: building },
    { key: "next", heading: C.headings.next, sentences: next },
  ].filter((s) => s.sentences.length > 0) as StorySection[];

  return { title: C.title(ctx), sections };
}
