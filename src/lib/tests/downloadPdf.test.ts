import { describe, expect, it } from "vitest";
import { pageSlices, pdfFileName } from "../downloadPdf";

const block = (top: number, bottom: number) => ({ top, bottom });

describe("pageSlices", () => {
  it("keeps a short report on one page", () => {
    expect(pageSlices(800, 1000, [block(100, 500)])).toEqual([{ start: 0, end: 800 }]);
  });

  it("ends a page before a block that would be split", () => {
    const blocks = [block(100, 600), block(700, 1150), block(1200, 1800)];
    expect(pageSlices(1800, 1000, blocks)).toEqual([
      { start: 0, end: 700 },
      { start: 700, end: 1200 },
      { start: 1200, end: 1800 },
    ]);
  });

  it("never cuts through a block in the next column", () => {
    // Two on the left, one tall one on the right: 900 is inside the right one.
    const blocks = [block(600, 850), block(900, 1100), block(600, 1100)];
    expect(pageSlices(1200, 1000, blocks)[0]).toEqual({ start: 0, end: 600 });
  });

  it("cuts a block that is taller than a page", () => {
    expect(pageSlices(2500, 1000, [])).toEqual([
      { start: 0, end: 1000 },
      { start: 1000, end: 2000 },
      { start: 2000, end: 2500 },
    ]);
  });
});

describe("pdfFileName", () => {
  it("names the file after the report", () => {
    expect(pdfFileName("Fall 2026 on UT co-foundr")).toBe("Fall 2026 on UT co-foundr.pdf");
  });

  it("drops characters a file system refuses", () => {
    expect(pdfFileName('A/B: "C"?')).toBe("A B C.pdf");
    expect(pdfFileName("///")).toBe("report.pdf");
  });
});
