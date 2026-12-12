import { NextResponse } from "next/server";
import { requireOrgAdmin } from "@/features/school/auth/org-admin";
import { getSemesterOptions } from "@/features/school/services/reports/semester";

// The semesters this school can build a report for, newest first.
export async function GET() {
  const auth = await requireOrgAdmin();
  if (auth instanceof NextResponse) return auth;

  try {
    return NextResponse.json({
      semesters: await getSemesterOptions(auth.orgId),
    });
  } catch (error) {
    console.error("Semester list failed:", error);
    return NextResponse.json(
      { error: "Failed to load semesters" },
      { status: 500 },
    );
  }
}
