/**
 * "match-reasons-v1" rollout switch. Server-only: reads MATCH_REASONS_V1_ORGS,
 * a comma-separated list of school slugs (e.g. "ut"). Unset or empty means off
 * for every school. Client components get the result through the school
 * layout (useSchool().features.matchReasons), never by reading the env var.
 */
export function isMatchReasonsEnabled(orgSlug: string | null | undefined): boolean {
  if (!orgSlug) return false;
  const enabled = (process.env.MATCH_REASONS_V1_ORGS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return enabled.includes(orgSlug.trim().toLowerCase());
}
