import { describe, expect, it, vi } from "vitest";
import { printWithTitle } from "../printWithTitle";

function fakeWindow(onPrint: () => void = () => {}) {
  const listeners = new Map<string, () => void>();
  return {
    print: vi.fn(onPrint),
    addEventListener: vi.fn((type: string, fn: () => void) => {
      listeners.set(type, fn);
    }),
    removeEventListener: vi.fn((type: string) => {
      listeners.delete(type);
    }),
    fire: (type: string) => listeners.get(type)?.(),
    has: (type: string) => listeners.has(type),
  };
}

describe("printWithTitle", () => {
  it("titles the page while the print dialog is open", () => {
    const doc = { title: "Admin" };
    const win = fakeWindow(() => {
      expect(doc.title).toBe("Fall 2026 on UT co-foundr");
    });
    printWithTitle("Fall 2026 on UT co-foundr", win, doc);
    expect(win.print).toHaveBeenCalledTimes(1);
  });

  it("puts the original title back once printing is done", () => {
    const doc = { title: "Admin" };
    const win = fakeWindow();
    printWithTitle("Fall 2026 on UT co-foundr", win, doc);
    expect(doc.title).toBe("Fall 2026 on UT co-foundr");
    win.fire("afterprint");
    expect(doc.title).toBe("Admin");
  });

  it("stops listening after it has restored the title", () => {
    const win = fakeWindow();
    printWithTitle("Report", win, { title: "Admin" });
    expect(win.has("afterprint")).toBe(true);
    win.fire("afterprint");
    expect(win.has("afterprint")).toBe(false);
  });

  it("restores the title and rethrows if printing fails", () => {
    const doc = { title: "Admin" };
    const win = fakeWindow(() => {
      throw new Error("blocked");
    });
    expect(() => printWithTitle("Report", win, doc)).toThrow("blocked");
    expect(doc.title).toBe("Admin");
    expect(win.has("afterprint")).toBe(false);
  });
});
