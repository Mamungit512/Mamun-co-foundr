import { describe, expect, it } from "vitest";
import { SLIVER_PCT, barRows, changeVs } from "./reportDisplay";

const row = (key: string, count: number) => ({ key, label: key, count });

describe("barRows", () => {
  it("measures each bar against the longest", () => {
    const bars = barRows([row("a", 40), row("b", 20), row("c", 10)]);
    expect(bars.map((b) => b.widthPct)).toEqual([100, 50, 25]);
    expect(bars.map((b) => b.countText)).toEqual(["40", "20", "10"]);
  });

  it("draws the same sliver for 1, 2, 3 and 4, so a bar cannot give the count away", () => {
    const widths = [1, 2, 3, 4].map(
      (n) => barRows([row("big", 100), row("small", n)])[1].widthPct,
    );
    expect(new Set(widths)).toEqual(new Set([SLIVER_PCT]));
  });

  it("labels small counts 'fewer than 5' and draws nothing for zero", () => {
    const bars = barRows([row("a", 100), row("b", 3), row("c", 0)]);
    expect(bars[1].countText).toBe("fewer than 5");
    expect(bars[2]).toMatchObject({ countText: "0", widthPct: 0 });
  });

  it("does not let a small count set the scale", () => {
    // Without safe rows there is nothing to measure against.
    const bars = barRows([row("a", 4), row("b", 2), row("c", 0)]);
    expect(bars.map((b) => b.widthPct)).toEqual([SLIVER_PCT, SLIVER_PCT, 0]);
  });

  it("keeps a safe row visible next to a much larger one", () => {
    expect(barRows([row("big", 5000), row("five", 5)])[1].widthPct).toBe(1);
  });

  it("formats large counts with separators", () => {
    expect(barRows([row("a", 1204)])[0].countText).toBe("1,204");
  });

  it("copes with no rows", () => {
    expect(barRows([])).toEqual([]);
  });
});

describe("changeVs", () => {
  it("says up, down or no change, naming the semester compared to", () => {
    expect(changeVs(64, 50, "Summer 2026")).toEqual({
      direction: "up",
      text: "Up 14 vs Summer 2026",
    });
    expect(changeVs(50, 64, "Summer 2026")).toEqual({
      direction: "down",
      text: "Down 14 vs Summer 2026",
    });
    expect(changeVs(50, 50, "Summer 2026")).toEqual({
      direction: "same",
      text: "No change vs Summer 2026",
    });
  });

  it("has nothing to say without a previous semester", () => {
    expect(changeVs(64, null, "Summer 2026")).toBeNull();
  });

  it("stays quiet when either number is a small count", () => {
    expect(changeVs(3, 50, "Summer 2026")).toBeNull();
    expect(changeVs(50, 2, "Summer 2026")).toBeNull();
  });

  it("compares against zero", () => {
    expect(changeVs(12, 0, "Summer 2026")?.text).toBe("Up 12 vs Summer 2026");
    expect(changeVs(0, 12, "Summer 2026")?.text).toBe("Down 12 vs Summer 2026");
    expect(changeVs(0, 0, "Summer 2026")?.direction).toBe("same");
  });

  it("puts separators in large changes", () => {
    expect(changeVs(2500, 1000, "Summer 2026")?.text).toBe("Up 1,500 vs Summer 2026");
  });
});
