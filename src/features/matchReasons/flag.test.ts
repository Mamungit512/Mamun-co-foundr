import { afterEach, describe, expect, it, vi } from "vitest";
import { isMatchReasonsEnabled } from "./flag";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isMatchReasonsEnabled", () => {
  it("is off when the env var is unset", () => {
    vi.stubEnv("MATCH_REASONS_V1_ORGS", "");
    expect(isMatchReasonsEnabled("ut")).toBe(false);
  });

  it("is on only for listed slugs", () => {
    vi.stubEnv("MATCH_REASONS_V1_ORGS", "ut");
    expect(isMatchReasonsEnabled("ut")).toBe(true);
    expect(isMatchReasonsEnabled("other-school")).toBe(false);
  });

  it("handles lists, whitespace and case", () => {
    vi.stubEnv("MATCH_REASONS_V1_ORGS", " UT , asu ");
    expect(isMatchReasonsEnabled("ut")).toBe(true);
    expect(isMatchReasonsEnabled("asu")).toBe(true);
    expect(isMatchReasonsEnabled("mit")).toBe(false);
  });

  it("is off for a missing slug", () => {
    vi.stubEnv("MATCH_REASONS_V1_ORGS", "ut");
    expect(isMatchReasonsEnabled(null)).toBe(false);
    expect(isMatchReasonsEnabled(undefined)).toBe(false);
  });
});
