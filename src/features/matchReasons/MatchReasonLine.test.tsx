import { beforeEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { MatchReasonResponse } from "./types";

const useMatchReason = vi.fn();
vi.mock("./useMatchReason", () => ({
  useMatchReason: (...a: unknown[]) => useMatchReason(...a),
  useHideMatchReason: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock("react-hot-toast", () => ({ default: { error: vi.fn() } }));

import MatchReasonLine from "./MatchReasonLine";

const render = (data: MatchReasonResponse | undefined) => {
  useMatchReason.mockReturnValue({ data });
  return renderToStaticMarkup(createElement(MatchReasonLine, { otherUserId: "user_Bob" }));
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe("MatchReasonLine", () => {
  it("shows the line with a Hide button, kept out of PostHog autocapture", () => {
    const html = render({
      matched: true,
      hidden: false,
      reason: "You're both interested in building in EdTech.",
    });
    expect(html).toContain("Why you matched");
    expect(html).toContain("You&#x27;re both interested in building in EdTech.");
    expect(html).toContain(">Hide</button>");
    expect(html).toMatch(/class="ph-no-capture /);
  });

  it("renders nothing before the data loads, for a non-match, or once hidden", () => {
    expect(render(undefined)).toBe("");
    expect(render({ matched: false, reason: null, hidden: false })).toBe("");
    expect(render({ matched: true, reason: null, hidden: true })).toBe("");
  });
});
