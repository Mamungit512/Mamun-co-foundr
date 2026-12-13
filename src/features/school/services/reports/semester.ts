import { createClient } from "@supabase/supabase-js";
import {
  listSemesters,
  nextSemester,
  previousSemester,
  type Semester,
} from "@/lib/semesters";
import {
  getPairConversations,
  getRetentionBase,
  selectAll,
} from "@/features/school/services/retention";
import { listMeetupsForReport } from "@/features/meetups/server/adminData";
import { getTermsForOrg } from "./semesterTerms";
import {
  buildSemesterReport,
  type SemesterInputs,
  type SemesterReport,
} from "./semesterMath";

// The only module that gathers the semester report's data. Every query is
// scoped to the admin's own orgId, which always comes from requireOrgAdmin().
//
// Selects are explicit, so names and emails are never read. Meetups come
// through meetups/server/adminData.ts, the one door that keeps the message
// students write to each other out of every admin view.

function supabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
}

type Db = ReturnType<typeof supabase>;

const CHUNK = 200;

function chunks<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

async function loadProfileAttributes(
  db: Db,
  orgId: string,
  userIds: string[],
): Promise<SemesterInputs["profiles"]> {
  const college = new Map<string, string | null>();
  const technical = new Map<string, boolean | null>();
  for (const ids of chunks(userIds, CHUNK)) {
    const [schoolRows, profileRows] = await Promise.all([
      db
        .from("school_profiles")
        .select("user_id, college")
        .eq("organization_id", orgId)
        .in("user_id", ids),
      db
        .from("profiles")
        .select("user_id, is_technical")
        .in("user_id", ids)
        .is("deleted_at", null),
    ]);
    if (schoolRows.error || profileRows.error) {
      throw new Error("Failed to load semester report");
    }
    for (const r of schoolRows.data ?? []) {
      if (!college.has(r.user_id)) college.set(r.user_id, r.college);
    }
    for (const r of profileRows.data ?? []) technical.set(r.user_id, r.is_technical);
  }
  return userIds.map((userId) => ({
    userId,
    college: college.get(userId) ?? null,
    isTechnical: technical.get(userId) ?? null,
  }));
}

async function loadConversations(
  db: Db,
  completedIds: Set<string>,
): Promise<Pick<SemesterInputs, "conversations" | "messages">> {
  const pairs = await getPairConversations(completedIds);
  const usersByConv = new Map(pairs);
  const firstMessage = new Map<string, string>();
  const messages: SemesterInputs["messages"] = [];

  for (const ids of chunks([...usersByConv.keys()], 100)) {
    const rows = await selectAll<{
      conversation_id: string;
      sender_id: string | null;
      created_at: string | null;
    }>((from, to) =>
      db
        .from("messages")
        .select("conversation_id, sender_id, created_at")
        .in("conversation_id", ids)
        .order("id")
        .range(from, to),
    );
    for (const r of rows) {
      if (!r.created_at) continue;
      messages.push({ senderId: r.sender_id, createdAt: r.created_at });
      const seen = firstMessage.get(r.conversation_id);
      if (!seen || r.created_at < seen) firstMessage.set(r.conversation_id, r.created_at);
    }
  }

  // A conversation counts once it has a message, as in the Overview.
  const conversations = [...firstMessage.entries()].map(([id, firstMessageAt]) => ({
    userIds: usersByConv.get(id)!,
    firstMessageAt,
  }));
  return { conversations, messages };
}

async function loadInputs(orgId: string): Promise<SemesterInputs> {
  const db = supabase();
  const { students, completed } = await getRetentionBase(orgId);
  const completedIds = new Set(completed.map((p) => p.userId));

  const [profiles, intents, links, meetups, conv] = await Promise.all([
    loadProfileAttributes(db, orgId, [...completedIds]),
    selectAll<{ from_user_id: string; to_user_id: string; created_at: string }>(
      (from, to) =>
        db
          .from("match_intents")
          .select("from_user_id, to_user_id, created_at")
          .eq("organization_id", orgId)
          .order("id")
          .range(from, to),
    ),
    selectAll<{ user_a_id: string; user_b_id: string; created_at: string }>(
      (from, to) =>
        db
          .from("cofounder_links")
          .select("user_a_id, user_b_id, created_at")
          .eq("organization_id", orgId)
          .order("id")
          .range(from, to),
    ),
    listMeetupsForReport(orgId),
    loadConversations(db, completedIds),
  ]);

  return {
    students: students.map((s) => ({ id: s.id, createdAt: s.createdAt })),
    completed,
    profiles,
    intents: intents.map((i) => ({
      fromId: i.from_user_id,
      toId: i.to_user_id,
      createdAt: i.created_at,
    })),
    links: links.map((l) => ({
      aId: l.user_a_id,
      bId: l.user_b_id,
      createdAt: l.created_at,
    })),
    ...conv,
    meetups,
  };
}

/** The semesters the picker offers for this school, newest first. */
export async function getSemesterOptions(
  orgId: string,
  now: Date = new Date(),
): Promise<Semester[]> {
  return listSemesters(await getTermsForOrg(orgId, now), now);
}

/**
 * The report for one semester, or null when the school has no such semester
 * (unknown id, or one that has not started yet).
 */
export async function getSemesterReport(
  orgId: string,
  semesterId: string,
  now: Date = new Date(),
): Promise<SemesterReport | null> {
  const terms = await getTermsForOrg(orgId, now);
  const semester = listSemesters(terms, now).find((s) => s.id === semesterId);
  if (!semester) return null;

  const inputs = await loadInputs(orgId);
  return buildSemesterReport(
    inputs,
    semester,
    previousSemester(terms, semester.id),
    nextSemester(terms, semester.id),
    now,
  );
}
