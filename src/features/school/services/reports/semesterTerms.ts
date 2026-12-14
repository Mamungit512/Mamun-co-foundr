import { createClient } from "@supabase/supabase-js";
import {
  defaultTerms,
  SCHOOL_TIME_ZONE,
  type Semester,
} from "@/lib/semesters";
import { ORG_REGISTRY } from "@/features/school/registry/registry";

// The one place a school's term list comes from: its published dates from the
// registry, with the calendar rule for the rest. When schools can save their own
// dates, this is the function that overlays them.
export async function getTermsForOrg(
  orgId: string,
  now: Date = new Date(),
): Promise<Semester[]> {
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );

  const [org, firstProfile] = await Promise.all([
    db.from("organizations").select("created_at, slug").eq("id", orgId).single(),
    db
      .from("school_profiles")
      .select("created_at")
      .eq("organization_id", orgId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);
  if (org.error || !org.data) throw new Error("Organization not found");
  if (firstProfile.error) throw new Error("Failed to load semesters");

  // Start at whichever is earlier: the school joining or its first profile, so
  // data that predates the organization row is never left out of every term.
  const dates = [org.data.created_at, firstProfile.data?.created_at]
    .filter((d): d is string => !!d)
    .map((d) => new Date(d));
  const since = dates.length
    ? new Date(Math.min(...dates.map((d) => d.getTime())))
    : now;

  return defaultTerms(
    since,
    now,
    SCHOOL_TIME_ZONE,
    ORG_REGISTRY[org.data.slug]?.semesterReport?.terms,
  );
}
