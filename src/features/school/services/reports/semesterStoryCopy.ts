// The wording of the semester story, and nothing but the wording.
//
// Every sentence is a template. By the time a template runs, the numbers are
// already formatted ("1,204", or "fewer than 5" for small counts), so they
// drop straight into the text. Which sentences appear, in what order, and
// when one is left out is decided in semesterStory.ts.
//
// Editing rules:
//   - Keep every {number} in place. Do not write a number into a sentence.
//   - Counts above can read "fewer than 5", so write them as plurals
//     ("... students", "... meetups") and never as "1 student".
//   - No dashes in the text. Use commas and full stops.

export type CopyContext = {
  /** The school, as it should read in a sentence, e.g. "UT". */
  org: string;
  /** The semester, e.g. "Fall 2026". */
  label: string;
};

export const STORY_COPY = {
  title: ({ org, label }: CopyContext) => `${label} on ${org} co-foundr`,

  headings: {
    showedUp: "Who showed up",
    connected: "Who connected",
    met: "Who met",
    building: "Who's building",
    next: "What's next",
  },

  showedUp: {
    signedUpAndFinished: (
      c: CopyContext & { signups: string; completed: string },
    ) =>
      `${c.signups} ${c.org} students signed up for ${c.org} co-foundr in ${c.label}, and ${c.completed} finished a founder profile.`,
    signedUpOnly: (c: CopyContext & { signups: string }) =>
      `${c.signups} ${c.org} students signed up for ${c.org} co-foundr in ${c.label}.`,
    finishedOnly: (c: CopyContext & { completed: string }) =>
      `${c.completed} ${c.org} students finished a founder profile in ${c.label}.`,
    // The semester is still running.
    cohortNow: (c: CopyContext & { cohort: string }) =>
      `The cohort now stands at ${c.cohort} founders.`,
    // The semester is over.
    cohortEnd: (c: CopyContext & { cohort: string }) =>
      `The cohort closed out ${c.label} at ${c.cohort} founders.`,
  },

  connected: {
    interest: (c: CopyContext & { interest: string }) =>
      `Students sent interest to each other ${c.interest} times.`,
    matches: (c: CopyContext & { matches: string }) =>
      `${c.matches} pairs matched with each other.`,
    conversations: (c: CopyContext & { conversations: string }) =>
      `${c.conversations} conversations got started.`,
  },

  met: {
    proposedAndConfirmed: (
      c: CopyContext & { proposed: string; confirmed: string },
    ) =>
      `Students proposed ${c.proposed} campus meetups, and ${c.confirmed} were confirmed.`,
    proposedOnly: (c: CopyContext & { proposed: string }) =>
      `Students proposed ${c.proposed} campus meetups.`,
    acceptance: (c: CopyContext & { percent: string }) =>
      `${c.percent}% of the meetups that got an answer were accepted.`,
    spotsOne: (c: CopyContext & { spot: string }) =>
      `The most-used campus spot was ${c.spot}.`,
    spotsMany: (c: CopyContext & { spots: string }) =>
      `The most-used campus spots were ${c.spots}.`,
  },

  building: {
    schoolsOne: (c: CopyContext & { school: string }) =>
      `The largest group of founders came from ${c.school}.`,
    schoolsMany: (c: CopyContext & { schools: string }) =>
      `The largest groups of founders came from ${c.schools}.`,
    technical: (
      c: CopyContext & { technical: string; nonTechnical: string },
    ) =>
      `Of the founders who finished a profile in ${c.label}, ${c.technical} are technical and ${c.nonTechnical} are non-technical.`,
  },

  next: {
    // `roadmap` reads as a list, e.g. "Workspace Collaboration and faculty check-ins".
    coming: (c: CopyContext & { next: string; roadmap: string }) =>
      `In ${c.next}, ${c.org} co-foundr is adding ${c.roadmap}.`,
  },
};

/** What is coming next for UT. Shown under "What's next". */
export const UT_ROADMAP = ["Workspace Collaboration", "faculty check-ins"];
