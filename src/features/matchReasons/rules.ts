import { SECTOR_INTEREST_LABELS } from "@/features/school/data/utSchoolsAndMajors";

/**
 * "Why you were matched" (v1): a short line built from what two matched
 * students share, using fixed templates. Pure: no I/O, no AI model.
 *
 * Only three fields may appear, all fixed option sets already shown to the
 * other student on the profile card: sector interests, intent and founder
 * archetype. Never free text, never anything sensitive. Every sentence states
 * a value present in both profiles; nothing claims the two are complementary
 * or a good fit. Unknown values are ignored, never echoed.
 */

export type ReasonProfile = {
  /** school_profiles.sector_interests (slugs). */
  sectors: readonly string[] | null;
  /** school_profiles.intent. */
  intent: string | null;
  /** profiles.archetype. */
  archetype: string | null;
};

export type ReasonFact = "sectors" | "intent" | "archetype";

export type MatchReason = {
  text: string;
  /** Which facts the line states, in order. Empty means the fallback line. */
  facts: ReasonFact[];
};

type Intent = "join_me" | "seeking_to_join" | "no_preference";
const INTENTS = new Set<string>(["join_me", "seeking_to_join", "no_preference"]);

const ARCHETYPE_LABELS: Record<string, string> = {
  the_scaler: "The Scaler",
  the_steward: "The Steward",
  the_architect: "The Architect",
};

// Canonical sector order, so a pair's line doesn't depend on who picked first.
const SECTOR_ORDER = Object.keys(SECTOR_INTEREST_LABELS) as UTSectorInterest[];

/** "A", "A and B", "A, B and C". */
function list(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

const SECTOR_TEMPLATES: ((s: string, plural: boolean) => string)[] = [
  (s) => `You're both interested in building in ${s}.`,
  (s, plural) => `You both picked ${s} as ${plural ? "spaces" : "a space"} you want to build in.`,
  (s, plural) => `${s} ${plural ? "are" : "is"} on both of your lists.`,
];

// Keyed by the two intents in sorted order.
const INTENT_TEMPLATES: Record<string, string[]> = {
  "join_me|seeking_to_join": [
    "One of you has an idea and needs a co-founder, and the other wants to join one.",
    "One of you is looking for a co-founder for an idea, and the other is looking for an idea to join.",
  ],
  "join_me|join_me": [
    "You both have an idea and are looking for a co-founder.",
    "You're both looking for a co-founder for your own idea.",
  ],
  "seeking_to_join|seeking_to_join": ["You both want to join another founder's idea."],
  "join_me|no_preference": ["One of you has an idea, and the other is open to joining one."],
  "no_preference|seeking_to_join": [
    "One of you wants to join an idea, and the other is open to starting one.",
  ],
  "no_preference|no_preference": ["You're both open to starting something or joining one."],
};

const ARCHETYPE_TEMPLATES: ((type: string) => string)[] = [
  (type) => `You both picked ${type} as your founder type.`,
  (type) => `You both see yourselves as ${type}.`,
];

// Order of facts in the line. Two "I'll join" students rank last: that pairing
// says less than one with an idea and one who wants to join (decided with
// Robbie). Ties keep this list's order.
const WEIGHT = {
  sectors: 30,
  intent: 20,
  intentBothJoining: 5,
  archetype: 10,
};

/** Stable small hash, so one pair always gets the same wording. FNV-1a. */
function hash(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function pick<T>(options: T[], pairKey: string, slot: string): T {
  return options[hash(`${pairKey}:${slot}`) % options.length];
}

/** Order-independent key for a pair of user ids. */
export function pairKey(userA: string, userB: string): string {
  return userA < userB ? `${userA}:${userB}` : `${userB}:${userA}`;
}

function sharedSectors(a: ReasonProfile, b: ReasonProfile): string[] {
  const inB = new Set(b.sectors ?? []);
  const shared = new Set((a.sectors ?? []).filter((s) => inB.has(s)));
  return SECTOR_ORDER.filter((s) => shared.has(s))
    .slice(0, 3)
    .map((s) => SECTOR_INTEREST_LABELS[s]);
}

/**
 * The line both students see. `schoolName` is the school's approved name
 * (e.g. "University of Texas"), used only in the fallback.
 */
export function buildMatchReason(
  a: ReasonProfile,
  b: ReasonProfile,
  opts: { pairKey: string; schoolName: string },
): MatchReason {
  const parts: { fact: ReasonFact; weight: number; text: string }[] = [];

  const sectors = sharedSectors(a, b);
  if (sectors.length > 0) {
    const template = pick(SECTOR_TEMPLATES, opts.pairKey, "sectors");
    parts.push({
      fact: "sectors",
      weight: WEIGHT.sectors,
      text: template(list(sectors), sectors.length > 1),
    });
  }

  if (a.intent && b.intent && INTENTS.has(a.intent) && INTENTS.has(b.intent)) {
    const key = [a.intent as Intent, b.intent as Intent].sort().join("|");
    const options = INTENT_TEMPLATES[key];
    if (options) {
      parts.push({
        fact: "intent",
        weight: key === "seeking_to_join|seeking_to_join" ? WEIGHT.intentBothJoining : WEIGHT.intent,
        text: pick(options, opts.pairKey, "intent"),
      });
    }
  }

  const type = a.archetype && a.archetype === b.archetype ? ARCHETYPE_LABELS[a.archetype] : undefined;
  if (type) {
    parts.push({
      fact: "archetype",
      weight: WEIGHT.archetype,
      text: pick(ARCHETYPE_TEMPLATES, opts.pairKey, "archetype")(type),
    });
  }

  if (parts.length === 0) {
    return {
      text: `You both joined ${opts.schoolName} Co-Foundr looking for a co-founder.`,
      facts: [],
    };
  }

  // Stable sort: equal weights keep insertion order.
  parts.sort((x, y) => y.weight - x.weight);
  return { text: parts.map((p) => p.text).join(" "), facts: parts.map((p) => p.fact) };
}
