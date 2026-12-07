import { describe, expect, it } from "vitest";
import { buildMatchReason, pairKey, type ReasonProfile } from "./rules";

const SCHOOL = "University of Texas";
const opts = (key = "user_a:user_b") => ({ pairKey: key, schoolName: SCHOOL });

const p = (
  sectors: string[] | null,
  intent: string | null = null,
  archetype: string | null = null,
): ReasonProfile => ({ sectors, intent, archetype });

const SECTOR_LINES = (s: string, plural = false) => [
  `You're both interested in building in ${s}.`,
  `You both picked ${s} as ${plural ? "spaces" : "a space"} you want to build in.`,
  `${s} ${plural ? "are" : "is"} on both of your lists.`,
];

describe("buildMatchReason: facts", () => {
  it("names only the sectors both picked", () => {
    const r = buildMatchReason(p(["ai_ml", "edtech"]), p(["edtech", "fintech"]), opts());
    expect(r.facts).toEqual(["sectors"]);
    expect(SECTOR_LINES("EdTech")).toContain(r.text);
  });

  it("lists two or three shared sectors in a fixed order, with plural wording", () => {
    const r = buildMatchReason(
      p(["data", "biotech", "healthtech"]),
      p(["healthtech", "biotech", "data"]),
      opts(),
    );
    // Order follows the sector list, not either student's picks.
    expect(SECTOR_LINES("Data, HealthTech and BioTech", true)).toContain(r.text);
  });

  it("states each intent pairing exactly", () => {
    const cases: [string, string, string[]][] = [
      ["join_me", "seeking_to_join", [
        "One of you has an idea and needs a co-founder, and the other wants to join one.",
        "One of you is looking for a co-founder for an idea, and the other is looking for an idea to join.",
      ]],
      ["join_me", "join_me", [
        "You both have an idea and are looking for a co-founder.",
        "You're both looking for a co-founder for your own idea.",
      ]],
      ["seeking_to_join", "seeking_to_join", ["You both want to join another founder's idea."]],
      ["join_me", "no_preference", ["One of you has an idea, and the other is open to joining one."]],
      ["seeking_to_join", "no_preference", [
        "One of you wants to join an idea, and the other is open to starting one.",
      ]],
      ["no_preference", "no_preference", ["You're both open to starting something or joining one."]],
    ];
    for (const [a, b, lines] of cases) {
      const r = buildMatchReason(p([], a), p([], b), opts());
      expect(r.facts).toEqual(["intent"]);
      expect(lines).toContain(r.text);
    }
  });

  it("mentions a founder type only when both picked the same one", () => {
    const same = buildMatchReason(p([], null, "the_architect"), p([], null, "the_architect"), opts());
    expect(same.facts).toEqual(["archetype"]);
    expect([
      "You both picked The Architect as your founder type.",
      "You both see yourselves as The Architect.",
    ]).toContain(same.text);

    const different = buildMatchReason(p([], null, "the_scaler"), p([], null, "the_steward"), opts());
    expect(different.facts).toEqual([]);
  });

  it("falls back to the always-true line when nothing is shared", () => {
    const r = buildMatchReason(p(["media"], null, null), p(["govtech"], "join_me", "the_architect"), opts());
    expect(r).toEqual({
      text: "You both joined University of Texas Co-Foundr looking for a co-founder.",
      facts: [],
    });
  });

  it("handles missing fields", () => {
    expect(buildMatchReason(p(null), p(null), opts()).facts).toEqual([]);
  });
});

describe("buildMatchReason: order and weight", () => {
  it("puts sectors, then intent, then founder type", () => {
    const r = buildMatchReason(
      p(["ai_ml"], "join_me", "the_scaler"),
      p(["ai_ml"], "seeking_to_join", "the_scaler"),
      opts(),
    );
    expect(r.facts).toEqual(["sectors", "intent", "archetype"]);
  });

  it("puts two 'I'll join' students last", () => {
    const r = buildMatchReason(
      p(["ai_ml"], "seeking_to_join", "the_scaler"),
      p(["ai_ml"], "seeking_to_join", "the_scaler"),
      opts(),
    );
    expect(r.facts).toEqual(["sectors", "archetype", "intent"]);
    expect(r.text.endsWith("You both want to join another founder's idea.")).toBe(true);
  });
});

describe("buildMatchReason: guardrails", () => {
  it("never echoes a value outside the allowed lists", () => {
    const r = buildMatchReason(
      p(["Immigration Tech", "Diversity & Inclusion", "ai_ml"], "something_else", "the_prophet"),
      p(["Immigration Tech", "Diversity & Inclusion", "ai_ml"], "something_else", "the_prophet"),
      opts(),
    );
    expect(r.facts).toEqual(["sectors"]);
    expect(r.text).not.toMatch(/Immigration|Diversity|something_else|prophet/i);
  });

  it("is the same line whichever student is first", () => {
    const a = p(["fintech", "ai_ml"], "join_me", "the_steward");
    const b = p(["ai_ml", "fintech"], "no_preference", "the_steward");
    const key = pairKey("user_b", "user_a");
    expect(buildMatchReason(a, b, opts(key))).toEqual(buildMatchReason(b, a, opts(key)));
  });

  it("is stable for a pair and varies across pairs", () => {
    const a = p(["edtech"], "join_me", "the_architect");
    const b = p(["edtech"], "seeking_to_join", "the_architect");
    expect(buildMatchReason(a, b, opts("x:y"))).toEqual(buildMatchReason(a, b, opts("x:y")));
    const texts = new Set(
      Array.from({ length: 40 }, (_, i) => buildMatchReason(a, b, opts(`u${i}:v${i}`)).text),
    );
    expect(texts.size).toBeGreaterThan(1);
  });

  it("never claims fit, complementarity or a score, and stays short", () => {
    const sectors = ["ai_ml", "edtech", "data", "fintech"];
    const intents = ["join_me", "seeking_to_join", "no_preference", null];
    const types = ["the_scaler", "the_steward", "the_architect", null];
    for (let i = 0; i < 200; i++) {
      const a = p([sectors[i % 4], sectors[(i + 1) % 4]], intents[i % 4], types[(i >> 2) % 4]);
      const b = p([sectors[(i + 2) % 4], sectors[i % 4]], intents[(i >> 1) % 4], types[i % 4]);
      const r = buildMatchReason(a, b, opts(`a${i}:b${i}`));
      expect(r.text).not.toMatch(/fit|complement|perfect|great|ideal|score|%|!/i);
      expect(r.text.match(/\./g)?.length ?? 0).toBeLessThanOrEqual(3);
      expect(r.text.startsWith("You") || r.text.startsWith("One of you") || /^[A-Z]/.test(r.text)).toBe(true);
    }
  });
});

describe("pairKey", () => {
  it("is order-independent", () => {
    expect(pairKey("user_b", "user_a")).toBe(pairKey("user_a", "user_b"));
  });
});
