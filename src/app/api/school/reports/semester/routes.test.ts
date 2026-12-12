import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";

const requireOrgAdmin = vi.fn();
const getSemesterReport = vi.fn();
const getSemesterOptions = vi.fn();

vi.mock("@/features/school/auth/org-admin", () => ({
  requireOrgAdmin: () => requireOrgAdmin(),
}));
vi.mock("@/features/school/services/reports/semester", () => ({
  getSemesterReport: (...a: unknown[]) => getSemesterReport(...a),
  getSemesterOptions: (...a: unknown[]) => getSemesterOptions(...a),
}));

import { GET as reportGET } from "./route";
import { GET as termsGET } from "./terms/route";

const ADMIN = { userId: "user_admin", orgId: "org-ut", email: "director@synthetic.test" };
const signedOut = () =>
  NextResponse.json({ error: "Unauthorized" }, { status: 401 });
const notAdmin = () =>
  NextResponse.json({ error: "Forbidden" }, { status: 403 });
const req = (url: string) => new NextRequest(`http://localhost${url}`);

beforeEach(() => {
  for (const fn of [requireOrgAdmin, getSemesterReport, getSemesterOptions]) {
    fn.mockReset();
  }
  requireOrgAdmin.mockResolvedValue(ADMIN);
  getSemesterReport.mockResolvedValue({ semester: { id: "fall-2026" } });
  getSemesterOptions.mockResolvedValue([{ id: "fall-2026" }]);
});

describe.each([
  ["report", () => reportGET(req("/api/school/reports/semester?semester=fall-2026"))],
  ["terms", () => termsGET()],
])("%s access", (_name, call) => {
  it("answers 401 when signed out", async () => {
    requireOrgAdmin.mockResolvedValue(signedOut());
    expect((await call()).status).toBe(401);
    expect(getSemesterReport).not.toHaveBeenCalled();
    expect(getSemesterOptions).not.toHaveBeenCalled();
  });

  it("answers 403 for someone who is not an admin", async () => {
    requireOrgAdmin.mockResolvedValue(notAdmin());
    expect((await call()).status).toBe(403);
    expect(getSemesterReport).not.toHaveBeenCalled();
    expect(getSemesterOptions).not.toHaveBeenCalled();
  });
});

describe("GET /api/school/reports/semester", () => {
  it("returns the report for the admin's own school", async () => {
    const res = await reportGET(
      req("/api/school/reports/semester?semester=fall-2026"),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ semester: { id: "fall-2026" } });
    expect(getSemesterReport).toHaveBeenCalledWith("org-ut", "fall-2026");
  });

  it("ignores a school named in the request", async () => {
    await reportGET(
      req(
        "/api/school/reports/semester?semester=fall-2026&orgId=org-other&organization_id=org-other",
      ),
    );
    expect(getSemesterReport).toHaveBeenCalledWith("org-ut", "fall-2026");
  });

  it("answers 400 without a semester", async () => {
    const res = await reportGET(req("/api/school/reports/semester"));
    expect(res.status).toBe(400);
    expect(getSemesterReport).not.toHaveBeenCalled();
  });

  it("answers 404 for a semester the school does not have", async () => {
    getSemesterReport.mockResolvedValue(null);
    const res = await reportGET(
      req("/api/school/reports/semester?semester=fall-2031"),
    );
    expect(res.status).toBe(404);
  });

  it("answers 500 without leaking the cause", async () => {
    getSemesterReport.mockRejectedValue(new Error("relation secret_table missing"));
    const res = await reportGET(
      req("/api/school/reports/semester?semester=fall-2026"),
    );
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("secret_table");
  });
});

describe("GET /api/school/reports/semester/terms", () => {
  it("lists the admin's own school's semesters", async () => {
    const res = await termsGET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ semesters: [{ id: "fall-2026" }] });
    expect(getSemesterOptions).toHaveBeenCalledWith("org-ut");
  });

  it("answers 500 when loading fails", async () => {
    getSemesterOptions.mockRejectedValue(new Error("db down"));
    expect((await termsGET()).status).toBe(500);
  });
});
