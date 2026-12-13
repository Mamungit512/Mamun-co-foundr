// Reports for tests: one hand-built, and a seeded generator for sweeps. Not
// used by any app code.

import {
  hasActivity,
  UNSPECIFIED_COLLEGE,
  type SemesterMetrics,
  type SemesterReport,
} from "./semesterMath";

export const BASE_METRICS: SemesterMetrics = {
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

export function makeReport(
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
    funnel: [
      { key: "signed_up", label: "Signed up", count: 120 },
      { key: "completed_profile", label: "Completed a profile", count: 86 },
      { key: "sent_interest", label: "Sent interest", count: 64 },
      { key: "matched", label: "Matched", count: 52 },
      { key: "conversation", label: "Started a conversation", count: 40 },
      { key: "proposed_meetup", label: "Proposed a meetup", count: 18 },
      { key: "confirmed_meetup", label: "Confirmed a meetup", count: 14 },
    ],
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

// A small seeded generator, so a failure can be reproduced.
export function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export function randomReport(rand: () => number): SemesterReport {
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
  const funnelLabels = [
    "Signed up",
    "Completed a profile",
    "Sent interest",
    "Matched",
    "Started a conversation",
    "Proposed a meetup",
    "Confirmed a meetup",
  ];
  return makeReport({
    metrics,
    meetups,
    funnel: funnelLabels.map((label, i) => ({
      key: `step_${i}`,
      label,
      count: count(),
    })),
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

export function allCounts(r: SemesterReport): Set<number> {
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
    ...r.funnel.map((f) => f.count),
    ...r.schools.map((s) => s.count),
    ...r.topLocations.flatMap((l) => [l.proposed, l.confirmed]),
  ];
  return new Set(values);
}

