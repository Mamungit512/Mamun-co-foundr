import { describe, expect, it } from "vitest";
import {
  MIN_SPIN_MS,
  PROGRESS_MESSAGES,
  STEP_MS,
  progressIndex,
} from "./semesterReportProgress";

describe("progressIndex", () => {
  it("starts on the first message", () => {
    expect(progressIndex(0)).toBe(0);
    expect(progressIndex(-50)).toBe(0);
    expect(progressIndex(NaN)).toBe(0);
  });

  it("moves to the next message every step", () => {
    expect(progressIndex(STEP_MS - 1)).toBe(0);
    expect(progressIndex(STEP_MS)).toBe(1);
    expect(progressIndex(STEP_MS * 2)).toBe(2);
    expect(progressIndex(STEP_MS * 3)).toBe(3);
  });

  it("holds on the last message while the data is still coming", () => {
    expect(progressIndex(MIN_SPIN_MS)).toBe(PROGRESS_MESSAGES.length - 1);
    expect(progressIndex(60_000)).toBe(PROGRESS_MESSAGES.length - 1);
  });

  it("spins long enough to show every message", () => {
    expect(MIN_SPIN_MS).toBe(PROGRESS_MESSAGES.length * STEP_MS);
  });

  it("uses the wording from the spec, in order", () => {
    expect([...PROGRESS_MESSAGES]).toEqual([
      "Counting signups…",
      "Matching up pairs…",
      "Tallying campus meetups…",
      "Writing the summary…",
    ]);
  });
});
