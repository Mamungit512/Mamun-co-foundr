import { describe, expect, it } from "vitest";
import { acceptancePercent, spotsToShow } from "./reportRules";
import type { MeetupMetrics } from "./semesterMath";

const meetups = (over: Partial<MeetupMetrics>): MeetupMetrics => ({
  proposed: 40,
  confirmed: 20,
  declined: 10,
  pending: 10,
  acceptanceRate: 20 / 30,
  ...over,
});

describe("acceptancePercent", () => {
  it("rounds the rate when every number behind it is safe", () => {
    expect(acceptancePercent(meetups({}))).toBe(67);
  });

  it("is null with no answers yet", () => {
    expect(acceptancePercent(meetups({ confirmed: 0, declined: 0, acceptanceRate: null }))).toBeNull();
  });

  it("is null when the answers, the confirmed or the declined are few", () => {
    expect(acceptancePercent(meetups({ confirmed: 3, declined: 20, acceptanceRate: 3 / 23 }))).toBeNull();
    expect(acceptancePercent(meetups({ confirmed: 30, declined: 2, acceptanceRate: 30 / 32 }))).toBeNull();
    expect(acceptancePercent(meetups({ confirmed: 3, declined: 1, acceptanceRate: 3 / 4 }))).toBeNull();
  });

  it("allows 100% when nothing was declined", () => {
    expect(acceptancePercent(meetups({ confirmed: 12, declined: 0, acceptanceRate: 1 }))).toBe(100);
  });
});

describe("spotsToShow", () => {
  const spots = ["a", "b", "c", "d"];

  it("names up to the limit when there are enough meetups", () => {
    expect(spotsToShow(meetups({ proposed: 22 }), spots, 3)).toEqual(["a", "b", "c"]);
  });

  it("names none when there are only a few meetups, or none", () => {
    expect(spotsToShow(meetups({ proposed: 4 }), spots, 3)).toEqual([]);
    expect(spotsToShow(meetups({ proposed: 0 }), spots, 3)).toEqual([]);
  });
});
