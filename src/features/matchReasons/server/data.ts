import { createClient } from "@supabase/supabase-js";
import { isValidClerkUserId } from "@/lib/validation";
import type { ReasonProfile } from "../rules";

/**
 * Service-role data access for "why you were matched". Server-only. Callers
 * must already have checked the flag, the caller's school and that the two
 * students are a mutual match.
 *
 * Reads exactly three profile fields (sector interests, intent, founder
 * archetype) and nothing else: no free text, nothing sensitive. The line built
 * from them is never stored or logged.
 */

function supabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
}

/** Both students' allowed fields, keyed by user id. Missing rows come back empty. */
export async function getReasonProfiles(
  orgId: string,
  userIds: [string, string],
): Promise<Record<string, ReasonProfile>> {
  const db = supabase();
  const [school, base] = await Promise.all([
    db
      .from("school_profiles")
      .select("user_id, intent, sector_interests")
      .eq("organization_id", orgId)
      .in("user_id", userIds),
    db.from("profiles").select("user_id, archetype").in("user_id", userIds),
  ]);
  if (school.error || base.error) throw new Error("reason profiles lookup failed");

  const out: Record<string, ReasonProfile> = {};
  for (const id of userIds) out[id] = { sectors: null, intent: null, archetype: null };
  for (const row of school.data ?? []) {
    out[row.user_id].sectors = (row.sector_interests as string[] | null) ?? null;
    out[row.user_id].intent = (row.intent as string | null) ?? null;
  }
  for (const row of base.data ?? []) {
    out[row.user_id].archetype = (row.archetype as string | null) ?? null;
  }
  return out;
}

/** Whether `userId` hid the line for their match with `otherUserId`. */
export async function isReasonHidden(userId: string, otherUserId: string): Promise<boolean> {
  const { data, error } = await supabase()
    .from("match_reason_hides")
    .select("user_id")
    .eq("user_id", userId)
    .eq("other_user_id", otherUserId)
    .maybeSingle();
  if (error) throw new Error("hide lookup failed");
  return !!data;
}

/** Hide the line for one match, for this student only. Idempotent. */
export async function hideReason(
  orgId: string,
  userId: string,
  otherUserId: string,
): Promise<void> {
  if (!isValidClerkUserId(userId) || !isValidClerkUserId(otherUserId)) {
    throw new Error("invalid user id");
  }
  const { error } = await supabase()
    .from("match_reason_hides")
    .upsert(
      { user_id: userId, other_user_id: otherUserId, organization_id: orgId },
      { onConflict: "user_id,other_user_id", ignoreDuplicates: true },
    );
  if (error) throw new Error("hide write failed");
}
