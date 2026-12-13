import { describe, it, expect } from "vitest";
import { countPhrase, formatCount, isSmallCount } from "../smallCount";

describe("isSmallCount", () => {
  it.each([1, 2, 3, 4])("treats %i as small", (n) => {
    expect(isSmallCount(n)).toBe(true);
  });

  it.each([0, 5, 6, 1204])("treats %i as safe to show", (n) => {
    expect(isSmallCount(n)).toBe(false);
  });

  it.each([-1, 2.5, NaN, Infinity])("rejects %s", (n) => {
    expect(() => isSmallCount(n)).toThrow(RangeError);
  });
});

describe("formatCount", () => {
  it("hides 1 to 4", () => {
    expect(formatCount(1)).toBe("fewer than 5");
    expect(formatCount(4)).toBe("fewer than 5");
  });

  it("shows zero and 5 or more exactly", () => {
    expect(formatCount(0)).toBe("0");
    expect(formatCount(5)).toBe("5");
    expect(formatCount(1204)).toBe("1,204");
  });
});

describe("countPhrase", () => {
  it("builds a phrase for every case", () => {
    expect(countPhrase(0, "students")).toBe("0 students");
    expect(countPhrase(3, "students")).toBe("fewer than 5 students");
    expect(countPhrase(12, "students")).toBe("12 students");
  });

  it("never leaks the exact small number", () => {
    for (const n of [1, 2, 3, 4]) {
      expect(countPhrase(n, "meetups")).not.toContain(String(n));
    }
  });
});
