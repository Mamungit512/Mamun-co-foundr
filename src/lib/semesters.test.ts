import { describe, expect, it } from "vitest";
import {
  SCHOOL_TIME_ZONE,
  defaultTerms,
  findSemester,
  formatSemesterRange,
  isInSemester,
  listSemesters,
} from "./semesters";
import { ORG_REGISTRY } from "@/features/school/registry/registry";

const published = ORG_REGISTRY.ut.semesterReport!.terms!;
const at = (iso: string) => new Date(iso);
const utTerms = (since: string, now: string) =>
  defaultTerms(at(since), at(now), SCHOOL_TIME_ZONE, published);

const terms = utTerms("2026-06-10T12:00:00Z", "2030-12-01T12:00:00Z");
const term = (id: string) => findSemester(terms, id)!;

describe("UT published terms", () => {
  it("shows exactly the registrar's dates", () => {
    expect(formatSemesterRange(term("fall-2026"))).toBe(
      "Aug 24, 2026 to Dec 14, 2026",
    );
    expect(formatSemesterRange(term("summer-2030"))).toBe(
      "Jun 5, 2030 to Aug 19, 2030",
    );
    for (const { id, firstDay, lastDay } of published) {
      const found = term(id);
      expect(found.status).toBe("confirmed");
      const day = (iso: string) =>
        at(iso).toLocaleDateString("en-CA", { timeZone: SCHOOL_TIME_ZONE });
      expect(day(found.startsAt)).toBe(firstDay);
      expect(day(new Date(at(found.endsAt).getTime() - 1).toISOString())).toBe(lastDay);
    }
  });

  it("counts from the first midnight to the last, in Austin", () => {
    const fall = term("fall-2026");
    expect(isInSemester("2026-08-24T04:59:59Z", fall)).toBe(false);
    expect(isInSemester("2026-08-24T05:00:00Z", fall)).toBe(true);
    expect(isInSemester("2026-12-15T05:59:59Z", fall)).toBe(true);
    expect(isInSemester("2026-12-15T06:00:00Z", fall)).toBe(false);
  });

  it("runs the last estimated term up to the first published one", () => {
    const summer = term("summer-2026");
    expect(summer.status).toBe("estimated");
    expect(summer.endsAt).toBe(term("fall-2026").startsAt);
  });

  it("starts the term after the last published one without overlapping", () => {
    const fall = term("fall-2030");
    expect(fall.status).toBe("estimated");
    expect(fall.startsAt).toBe(term("summer-2030").endsAt);
  });

  it("keeps the earlier term for a school that joined just before Fall began", () => {
    const early = utTerms("2026-08-10T12:00:00Z", "2026-09-01T12:00:00Z");
    expect(listSemesters(early, at("2026-09-01T12:00:00Z")).map((t) => t.id)).toEqual([
      "fall-2026",
      "summer-2026",
    ]);
  });

  it("does not offer Spring before its first day", () => {
    const list = (now: string) =>
      listSemesters(utTerms("2026-09-01T12:00:00Z", now), at(now))[0].id;
    expect(list("2027-01-10T12:00:00Z")).toBe("fall-2026");
    expect(list("2027-01-11T12:00:00Z")).toBe("spring-2027");
  });
});
