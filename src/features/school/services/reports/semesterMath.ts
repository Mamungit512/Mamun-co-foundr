// Pure counting for the semester report. No I/O, so every number has one
// definition and the whole module is testable without Clerk or Supabase.
//
// Every figure is computed from the same all-time inputs for any window, so
// "last semester" is the same function run on the previous term.
//
// Privacy: the output holds totals and campus spot names only. Inputs carry
// user ids, but none of them are ever copied into the result.

import { isInSemester, type Semester } from "@/lib/semesters";
import type { ReportMeetupRow } from "@/features/meetups/adminTypes";
import {
  getSchoolLabel,
  isUTCollege,
} from "@/features/school/data/utSchoolsAndMajors";

export type SemesterInputs = {
  /** Student (non-staff) accounts on the school's email domains. */
  students: { id: string; createdAt: string }[];
  /** Completed profiles: one row per student, deduplicated. */
  completed: { userId: string; completedAt: string }[];
  /** College and technical flag for completed profiles. */
  profiles: {
    userId: string;
    college: string | null;
    isTechnical: boolean | null;
  }[];
  /** "We Match" interest, one row per click. */
  intents: { fromId: string; toId: string; createdAt: string }[];
  /** Cofounder links made through invites. */
  links: { aId: string; bId: string; createdAt: string }[];
  /** Two-person conversations between completed students, with a message. */
  conversations: { userIds: string[]; firstMessageAt: string }[];
  /** Messages sent in those conversations. */
  messages: { senderId: string | null; createdAt: string }[];
  meetups: ReportMeetupRow[];
};

export type MeetupMetrics = {
  /** Meetups proposed this semester, whatever happened to them since. */
  proposed: number;
  confirmed: number;
  declined: number;
  /** Still waiting for an answer. */
  pending: number;
  /** Confirmed out of answered (confirmed + declined). Null until one is answered. */
  acceptanceRate: number | null;
};

export type SemesterMetrics = {
  /** Student accounts created this semester. */
  signups: number;
  /** Profiles completed this semester. */
  completedProfiles: number;
  /** All completed profiles as of the end of the semester (or today, if it is running). */
  cohortSize: number;
  /** Completed students who sent interest, sent a message, or proposed or answered a meetup. */
  activeUsers: number;
  /** Interest clicks sent this semester. */
  interestSent: number;
  /** Pairs that matched this semester. Includes cofounder-linked pairs, like the Overview. */
  mutualMatches: number;
  /** Conversations whose first message was this semester. */
  conversations: number;
  meetups: MeetupMetrics;
};

export type FunnelStage = { key: string; label: string; count: number };
export type BreakdownRow = { key: string; label: string; count: number };

export type SemesterReport = {
  semester: Pick<Semester, "id" | "label" | "startsAt" | "endsAt" | "status">;
  generatedAt: string;
  /** True while the semester has not ended, so numbers are "so far". */
  inProgress: boolean;
  /** False when nothing at all happened in the window: show the empty state. */
  hasData: boolean;
  metrics: SemesterMetrics;
  /** The term before this one. Null when there is none or it has no data. */
  previous: { id: string; label: string; metrics: SemesterMetrics } | null;
  /** The term after this one, for "what's next". Null when the school has none listed. */
  next: { id: string; label: string; startsAt: string } | null;
  /**
   * Distinct students at each step, counting activity inside the semester.
   * A returning student can be active without having signed up this semester,
   * so a later step can exceed an earlier one. Show steps, not percentages.
   */
  funnel: FunnelStage[];
  /** Students who completed a profile this semester, by college. */
  schools: BreakdownRow[];
  technical: { technical: number; nonTechnical: number; unknown: number };
  topLocations: { name: string; proposed: number; confirmed: number }[];
};

const TOP_LOCATIONS = 5;
export const UNSPECIFIED_COLLEGE = "unspecified";

const time = (iso: string) => new Date(iso).getTime();
const pairKey = (a: string, b: string) => [a, b].sort().join(":");

/** UT's schools get their catalog name; anything else is made readable. */
export function collegeLabel(key: string): string {
  if (key === UNSPECIFIED_COLLEGE) return "Not specified";
  if (isUTCollege(key)) return getSchoolLabel(key);
  // Not one of UT's catalog keys: "school_of_design" becomes "School Of Design".
  return key
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

// Each pair that has matched, with the moment it first did. A mutual match has
// no timestamp of its own: it forms when the second of the two interests is
// sent. A linked pair forms at the link. A pair that is both counts once, at
// the earlier. Both students must have completed profiles, as in the Overview.
function matchedPairs(
  inputs: SemesterInputs,
  completedIds: Set<string>,
): Map<string, { a: string; b: string; formedAt: number }> {
  const bothComplete = (a: string, b: string) =>
    completedIds.has(a) && completedIds.has(b);
  const pairs = new Map<string, { a: string; b: string; formedAt: number }>();
  const record = (a: string, b: string, at: number) => {
    const key = pairKey(a, b);
    const existing = pairs.get(key);
    if (!existing || at < existing.formedAt) pairs.set(key, { a, b, formedAt: at });
  };

  for (const l of inputs.links) {
    if (bothComplete(l.aId, l.bId)) record(l.aId, l.bId, time(l.createdAt));
  }

  // Earliest interest in each direction.
  const first = new Map<string, number>();
  for (const i of inputs.intents) {
    const key = `${i.fromId}>${i.toId}`;
    const t = time(i.createdAt);
    const seen = first.get(key);
    if (seen === undefined || t < seen) first.set(key, t);
  }
  for (const i of inputs.intents) {
    const back = first.get(`${i.toId}>${i.fromId}`);
    if (back === undefined || !bothComplete(i.fromId, i.toId)) continue;
    record(i.fromId, i.toId, Math.max(first.get(`${i.fromId}>${i.toId}`)!, back));
  }
  return pairs;
}

function emptyMeetups(): MeetupMetrics {
  return { proposed: 0, confirmed: 0, declined: 0, pending: 0, acceptanceRate: null };
}

type Window = {
  metrics: SemesterMetrics;
  funnel: FunnelStage[];
  windowMeetups: SemesterInputs["meetups"];
};

function computeWindow(inputs: SemesterInputs, semester: Semester): Window {
  const completedIds = new Set(inputs.completed.map((p) => p.userId));
  const isCompleted = (id: string | null): id is string =>
    id !== null && completedIds.has(id);
  const inWindow = (iso: string) => isInSemester(iso, semester);
  const end = time(semester.endsAt);

  const signups = inputs.students.filter((s) => inWindow(s.createdAt)).length;
  const completedProfiles = inputs.completed.filter((p) =>
    inWindow(p.completedAt),
  ).length;
  const cohortSize = inputs.completed.filter(
    (p) => time(p.completedAt) < end,
  ).length;

  const intents = inputs.intents.filter((i) => inWindow(i.createdAt));
  const interestSenders = new Set(
    intents.map((i) => i.fromId).filter(isCompleted),
  );

  const matchedStudents = new Set<string>();
  let mutualMatches = 0;
  for (const pair of matchedPairs(inputs, completedIds).values()) {
    if (!inWindow(new Date(pair.formedAt).toISOString())) continue;
    mutualMatches += 1;
    matchedStudents.add(pair.a);
    matchedStudents.add(pair.b);
  }

  const conversationStudents = new Set<string>();
  let conversations = 0;
  for (const c of inputs.conversations) {
    if (!inWindow(c.firstMessageAt)) continue;
    conversations += 1;
    for (const id of c.userIds) if (isCompleted(id)) conversationStudents.add(id);
  }

  const messageSenders = new Set(
    inputs.messages
      .filter((m) => inWindow(m.createdAt))
      .map((m) => m.senderId)
      .filter(isCompleted),
  );

  const windowMeetups = inputs.meetups.filter((m) => inWindow(m.createdAt));
  const meetups = emptyMeetups();
  const proposers = new Set<string>();
  const confirmedStudents = new Set<string>();
  for (const m of windowMeetups) {
    meetups.proposed += 1;
    if (isCompleted(m.proposerId)) proposers.add(m.proposerId);
    if (m.status === "accepted") {
      meetups.confirmed += 1;
      for (const id of [m.proposerId, m.recipientId]) {
        if (isCompleted(id)) confirmedStudents.add(id);
      }
    } else if (m.status === "declined") {
      meetups.declined += 1;
    } else {
      meetups.pending += 1;
    }
  }
  const answered = meetups.confirmed + meetups.declined;
  meetups.acceptanceRate = answered > 0 ? meetups.confirmed / answered : null;

  // Answering a meetup counts as activity too, dated by when it was answered.
  const responders = inputs.meetups
    .filter(
      (m) =>
        m.status !== "proposed" && m.respondedAt !== null && inWindow(m.respondedAt),
    )
    .map((m) => m.recipientId)
    .filter(isCompleted);

  const active = new Set([
    ...interestSenders,
    ...messageSenders,
    ...proposers,
    ...responders,
  ]);

  return {
    metrics: {
      signups,
      completedProfiles,
      cohortSize,
      activeUsers: active.size,
      interestSent: intents.length,
      mutualMatches,
      conversations,
      meetups,
    },
    funnel: [
      { key: "signed_up", label: "Signed up", count: signups },
      { key: "completed_profile", label: "Completed a profile", count: completedProfiles },
      { key: "sent_interest", label: "Sent interest", count: interestSenders.size },
      { key: "matched", label: "Matched", count: matchedStudents.size },
      { key: "conversation", label: "Started a conversation", count: conversationStudents.size },
      { key: "proposed_meetup", label: "Proposed a meetup", count: proposers.size },
      { key: "confirmed_meetup", label: "Confirmed a meetup", count: confirmedStudents.size },
    ],
    windowMeetups,
  };
}

export function computeMetrics(
  inputs: SemesterInputs,
  semester: Semester,
): SemesterMetrics {
  return computeWindow(inputs, semester).metrics;
}

/** True when anything at all happened in the window. */
export function hasActivity(m: SemesterMetrics): boolean {
  return (
    m.signups > 0 ||
    m.completedProfiles > 0 ||
    m.activeUsers > 0 ||
    m.interestSent > 0 ||
    m.mutualMatches > 0 ||
    m.conversations > 0 ||
    m.meetups.proposed > 0
  );
}

export function buildSemesterReport(
  inputs: SemesterInputs,
  semester: Semester,
  previousTerm: Semester | null,
  nextTerm: Semester | null,
  now: Date = new Date(),
): SemesterReport {
  const { metrics, funnel, windowMeetups } = computeWindow(inputs, semester);

  const prevMetrics = previousTerm ? computeMetrics(inputs, previousTerm) : null;
  const previous =
    previousTerm && prevMetrics && hasActivity(prevMetrics)
      ? { id: previousTerm.id, label: previousTerm.label, metrics: prevMetrics }
      : null;

  // Founders who completed a profile this semester.
  const profileById = new Map(inputs.profiles.map((p) => [p.userId, p]));
  const bySchool = new Map<string, number>();
  const technical = { technical: 0, nonTechnical: 0, unknown: 0 };
  for (const c of inputs.completed) {
    if (!isInSemester(c.completedAt, semester)) continue;
    const profile = profileById.get(c.userId);
    const key = profile?.college?.trim() || UNSPECIFIED_COLLEGE;
    bySchool.set(key, (bySchool.get(key) ?? 0) + 1);
    if (profile?.isTechnical === true) technical.technical += 1;
    else if (profile?.isTechnical === false) technical.nonTechnical += 1;
    else technical.unknown += 1;
  }
  const schools = [...bySchool.entries()]
    .map(([key, count]) => ({ key, label: collegeLabel(key), count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  const bySpot = new Map<string, { proposed: number; confirmed: number }>();
  for (const m of windowMeetups) {
    const spot = bySpot.get(m.locationName) ?? { proposed: 0, confirmed: 0 };
    spot.proposed += 1;
    if (m.status === "accepted") spot.confirmed += 1;
    bySpot.set(m.locationName, spot);
  }
  const topLocations = [...bySpot.entries()]
    .map(([name, v]) => ({ name, ...v }))
    .sort(
      (a, b) =>
        b.confirmed - a.confirmed ||
        b.proposed - a.proposed ||
        a.name.localeCompare(b.name),
    )
    .slice(0, TOP_LOCATIONS);

  return {
    semester: {
      id: semester.id,
      label: semester.label,
      startsAt: semester.startsAt,
      endsAt: semester.endsAt,
      status: semester.status,
    },
    generatedAt: now.toISOString(),
    inProgress: now.getTime() < time(semester.endsAt),
    hasData: hasActivity(metrics),
    metrics,
    previous,
    next: nextTerm
      ? { id: nextTerm.id, label: nextTerm.label, startsAt: nextTerm.startsAt }
      : null,
    funnel,
    schools,
    technical,
    topLocations,
  };
}
