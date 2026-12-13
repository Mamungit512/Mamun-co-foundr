import { NextRequest, NextResponse } from "next/server";
import { requireOrgAdmin } from "@/features/school/auth/org-admin";
import { getSemesterReport } from "@/features/school/services/reports/semester";

export type { SemesterReport } from "@/features/school/services/reports/semesterMath";

// GET /api/school/reports/semester?semester=fall-2026
// The school always comes from the admin's session, never from the request.
export async function GET(request: NextRequest) {
  const auth = await requireOrgAdmin();
  if (auth instanceof NextResponse) return auth;

  const semesterId = request.nextUrl.searchParams.get("semester");
  if (!semesterId) {
    return NextResponse.json({ error: "Missing semester" }, { status: 400 });
  }

  try {
    const report = await getSemesterReport(auth.orgId, semesterId);
    if (!report) {
      return NextResponse.json({ error: "Unknown semester" }, { status: 404 });
    }
    return NextResponse.json(report);
  } catch (error) {
    console.error("Semester report failed:", error);
    return NextResponse.json(
      { error: "Failed to build the semester report" },
      { status: 500 },
    );
  }
}
