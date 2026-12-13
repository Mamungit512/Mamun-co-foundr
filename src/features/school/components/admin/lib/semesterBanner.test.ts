import { describe, expect, it } from "vitest";
import { defaultTerms, findSemester } from "@/lib/semesters";
import {
  LEAD_DAYS,
  TAIL_DAYS,
  bannerCopy,
  bannerSemester,
  dismiss,
  dismissKey,
  isDismissed,
  pickInitialSemester,
  type StorageLike,
} from "./semesterBanner";

const DAY_MS = 86_400_000;
const at = (iso: string) => new Date(iso);
// A school that joined in January 2026, looked at from a year later.
const terms = defaultTerms(at("2026-01-10T12:00:00Z"), at("2027-03-01T12:00:00Z"));
const fall = findSemester(terms, "fall-2026")!;
const FALL_END = new Date(fall.endsAt).getTime();

describe("bannerSemester", () => {
  it("is quiet while a semester is well under way", () => {
    expect(bannerSemester(terms, at("2026-10-15T12:00:00Z"))).toBeNull();
  });

  it("appears two weeks before the semester ends", () => {
    const justBefore = new Date(FALL_END - LEAD_DAYS * DAY_MS - 1000);
    const atLead = new Date(FALL_END - LEAD_DAYS * DAY_MS);
    expect(bannerSemester(terms, justBefore)).toBeNull();
    expect(bannerSemester(terms, atLead)?.id).toBe("fall-2026");
  });

  it("stays through the end of the semester and for two months after", () => {
    expect(bannerSemester(terms, at("2026-12-20T12:00:00Z"))?.id).toBe("fall-2026");
    expect(bannerSemester(terms, at("2027-01-15T12:00:00Z"))?.id).toBe("fall-2026");
    const lastDay = new Date(FALL_END + TAIL_DAYS * DAY_MS - 1000);
    expect(bannerSemester(terms, lastDay)?.id).toBe("fall-2026");
  });

  it("goes away after the tail", () => {
    const after = new Date(FALL_END + TAIL_DAYS * DAY_MS);
    expect(bannerSemester(terms, after)).toBeNull();
  });

  it("offers the semester that just ended, not the one that just began", () => {
    // Jan 15, 2027: Spring 2027 has started, Fall 2026 ended two weeks ago.
    const result = bannerSemester(terms, at("2027-01-15T12:00:00Z"));
    expect(result?.id).toBe("fall-2026");
  });

  it("works for the short summer term", () => {
    expect(bannerSemester(terms, at("2026-07-25T12:00:00Z"))?.id).toBe("summer-2026");
  });

  it("is null with no semesters", () => {
    expect(bannerSemester([], at("2026-12-20T12:00:00Z"))).toBeNull();
  });

  it("never offers a semester that has not started", () => {
    const future = findSemester(terms, "spring-2027")!;
    expect(bannerSemester([future], at("2026-12-20T12:00:00Z"))).toBeNull();
  });

  it("prefers the most recent when windows overlap", () => {
    const short = [
      { ...fall, id: "a", startsAt: "2026-01-01T00:00:00.000Z", endsAt: "2026-03-01T00:00:00.000Z" },
      { ...fall, id: "b", startsAt: "2026-02-01T00:00:00.000Z", endsAt: "2026-03-10T00:00:00.000Z" },
    ];
    expect(bannerSemester(short, at("2026-03-05T00:00:00Z"))?.id).toBe("b");
  });
});

describe("bannerCopy", () => {
  it("invites a preview while the semester runs out", () => {
    expect(bannerCopy(fall, at("2026-12-20T12:00:00Z"))).toEqual({
      title: "Fall 2026 is almost over",
      body: "Preview the report now. Numbers are counted up to today.",
      action: "Preview the report",
    });
  });

  it("says the report is ready once the semester is over", () => {
    expect(bannerCopy(fall, at("2027-01-05T12:00:00Z"))).toEqual({
      title: "Your Fall 2026 report is ready",
      body: "See how the semester went, then save it as a PDF to forward.",
      action: "Open the report",
    });
  });

  it("switches at the first instant after the semester ends", () => {
    expect(bannerCopy(fall, new Date(FALL_END - 1)).title).toContain("almost over");
    expect(bannerCopy(fall, new Date(FALL_END)).title).toContain("is ready");
  });

  it("uses no dashes", () => {
    for (const now of [at("2026-12-20T12:00:00Z"), at("2027-01-05T12:00:00Z")]) {
      const c = bannerCopy(fall, now);
      expect(`${c.title} ${c.body} ${c.action}`).not.toMatch(/[–—]/);
    }
  });
});

describe("pickInitialSemester", () => {
  const list = [...terms].reverse(); // newest first, as the API returns them

  it("uses the semester asked for", () => {
    expect(pickInitialSemester(list, "fall-2026")).toBe("fall-2026");
  });

  it("falls back to the newest for a missing or unknown id", () => {
    expect(pickInitialSemester(list, null)).toBe(list[0].id);
    expect(pickInitialSemester(list, "fall-2031")).toBe(list[0].id);
    expect(pickInitialSemester(list, "<script>")).toBe(list[0].id);
  });

  it("is empty when there are no semesters", () => {
    expect(pickInitialSemester([], "fall-2026")).toBe("");
  });
});

function fakeStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
}

describe("dismissal", () => {
  it("starts out not dismissed, and remembers a dismissal", () => {
    const storage = fakeStorage();
    expect(isDismissed(storage, "org-ut", "fall-2026")).toBe(false);
    dismiss(storage, "org-ut", "fall-2026");
    expect(isDismissed(storage, "org-ut", "fall-2026")).toBe(true);
  });

  it("is per semester, so the next semester's banner still appears", () => {
    const storage = fakeStorage();
    dismiss(storage, "org-ut", "fall-2026");
    expect(isDismissed(storage, "org-ut", "spring-2027")).toBe(false);
  });

  it("is per school", () => {
    const storage = fakeStorage();
    dismiss(storage, "org-ut", "fall-2026");
    expect(isDismissed(storage, "org-other", "fall-2026")).toBe(false);
    expect(dismissKey("org-ut", "fall-2026")).not.toBe(dismissKey("org-other", "fall-2026"));
  });

  it("copes with storage that is missing or throws", () => {
    const broken: StorageLike = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(isDismissed(null, "org-ut", "fall-2026")).toBe(false);
    expect(isDismissed(broken, "org-ut", "fall-2026")).toBe(false);
    expect(() => dismiss(null, "org-ut", "fall-2026")).not.toThrow();
    expect(() => dismiss(broken, "org-ut", "fall-2026")).not.toThrow();
  });
});
