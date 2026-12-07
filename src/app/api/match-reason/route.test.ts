import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const auth = vi.fn();
const getOrgSlugById = vi.fn();
const isMutualMatch = vi.fn();
const getReasonProfiles = vi.fn();
const isReasonHidden = vi.fn();
const hideReason = vi.fn();
const checkRateLimit = vi.fn();

vi.mock("@clerk/nextjs/server", () => ({ auth: () => auth() }));
vi.mock("@/lib/rateLimit", () => ({
  checkRateLimit: (...a: unknown[]) => checkRateLimit(...a),
  rateLimitResponse: () => Response.json({ error: "slow down" }, { status: 429 }),
}));
vi.mock("@/features/meetups/server/data", () => ({
  getOrgSlugById: (...a: unknown[]) => getOrgSlugById(...a),
  isMutualMatch: (...a: unknown[]) => isMutualMatch(...a),
}));
vi.mock("@/features/matchReasons/server/data", () => ({
  getReasonProfiles: (...a: unknown[]) => getReasonProfiles(...a),
  isReasonHidden: (...a: unknown[]) => isReasonHidden(...a),
  hideReason: (...a: unknown[]) => hideReason(...a),
}));

import { GET, POST } from "./route";

// Synthetic ids and profiles only.
const ORG = "org-ut";
const ME = "user_Alice";
const THEM = "user_Bob";

const signedIn = (userId = ME, orgId: string | null = ORG) =>
  auth.mockResolvedValue({
    userId,
    sessionClaims: { metadata: orgId ? { organization_id: orgId } : {} },
  });

const get = (withId: string) =>
  new NextRequest(`http://localhost/api/match-reason?with=${encodeURIComponent(withId)}`);
const post = (body: unknown) =>
  new NextRequest("http://localhost/api/match-reason", {
    method: "POST",
    body: JSON.stringify(body),
  });

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("MATCH_REASONS_V1_ORGS", "ut");
  getOrgSlugById.mockResolvedValue("ut");
  checkRateLimit.mockResolvedValue({ allowed: true });
  signedIn();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("GET /api/match-reason", () => {
  it("is 401 when signed out", async () => {
    auth.mockResolvedValue({ userId: null, sessionClaims: null });
    expect((await GET(get(THEM))).status).toBe(401);
  });

  it("is 404 when the flag is off for the school", async () => {
    vi.stubEnv("MATCH_REASONS_V1_ORGS", "");
    expect((await GET(get(THEM))).status).toBe(404);
    expect(isMutualMatch).not.toHaveBeenCalled();
  });

  it("is 400 for a bad id or the caller themselves", async () => {
    expect((await GET(get("not a user"))).status).toBe(400);
    expect((await GET(get(ME))).status).toBe(400);
  });

  it("returns no line, and reads no profile, for someone who isn't a mutual match", async () => {
    isMutualMatch.mockResolvedValue(false);
    const res = await GET(get(THEM));
    expect(await res.json()).toEqual({ matched: false, reason: null, hidden: false });
    expect(getReasonProfiles).not.toHaveBeenCalled();
  });

  it("returns no line, and reads no profile, when the caller hid it", async () => {
    isMutualMatch.mockResolvedValue(true);
    isReasonHidden.mockResolvedValue(true);
    const res = await GET(get(THEM));
    expect(await res.json()).toEqual({ matched: true, reason: null, hidden: true });
    expect(getReasonProfiles).not.toHaveBeenCalled();
  });

  it("builds the line from the two profiles in the caller's school", async () => {
    isMutualMatch.mockResolvedValue(true);
    isReasonHidden.mockResolvedValue(false);
    getReasonProfiles.mockResolvedValue({
      [ME]: { sectors: ["edtech"], intent: "join_me", archetype: null },
      [THEM]: { sectors: ["edtech"], intent: "seeking_to_join", archetype: null },
    });
    const body = await (await GET(get(THEM))).json();
    expect(getReasonProfiles).toHaveBeenCalledWith(ORG, [ME, THEM]);
    expect(body.matched).toBe(true);
    expect(body.hidden).toBe(false);
    expect(body.reason).toMatch(/EdTech/);
    expect(body.reason).toMatch(/One of you/);
  });

  it("uses the school's approved name in the fallback line", async () => {
    isMutualMatch.mockResolvedValue(true);
    isReasonHidden.mockResolvedValue(false);
    getReasonProfiles.mockResolvedValue({
      [ME]: { sectors: null, intent: null, archetype: null },
      [THEM]: { sectors: null, intent: null, archetype: null },
    });
    const body = await (await GET(get(THEM))).json();
    expect(body.reason).toBe(
      "You both joined University of Texas Co-Foundr looking for a co-founder.",
    );
  });

  it("is 500 with a fixed message when a lookup fails", async () => {
    isMutualMatch.mockRejectedValue(new Error("db down"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await GET(get(THEM));
    expect(res.status).toBe(500);
    expect(spy).toHaveBeenCalledWith("[match-reason GET] failed");
    spy.mockRestore();
  });
});

describe("POST /api/match-reason (hide)", () => {
  it("is 404 when the flag is off", async () => {
    vi.stubEnv("MATCH_REASONS_V1_ORGS", "");
    expect((await POST(post({ otherUserId: THEM }))).status).toBe(404);
    expect(hideReason).not.toHaveBeenCalled();
  });

  it("is 400 for a bad id or the caller themselves", async () => {
    expect((await POST(post({ otherUserId: "nope nope" }))).status).toBe(400);
    expect((await POST(post({ otherUserId: ME }))).status).toBe(400);
  });

  it("only hides for a mutual match", async () => {
    isMutualMatch.mockResolvedValue(false);
    expect((await POST(post({ otherUserId: THEM }))).status).toBe(404);
    expect(hideReason).not.toHaveBeenCalled();
  });

  it("hides the line for the caller only", async () => {
    isMutualMatch.mockResolvedValue(true);
    const res = await POST(post({ otherUserId: THEM }));
    expect(res.status).toBe(200);
    expect(hideReason).toHaveBeenCalledWith(ORG, ME, THEM);
  });

  it("is rate limited", async () => {
    checkRateLimit.mockResolvedValue({ allowed: false });
    expect((await POST(post({ otherUserId: THEM }))).status).toBe(429);
    expect(hideReason).not.toHaveBeenCalled();
  });
});
