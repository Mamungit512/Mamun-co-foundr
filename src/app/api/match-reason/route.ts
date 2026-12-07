import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, rateLimitResponse } from "@/lib/rateLimit";
import { isValidClerkUserId } from "@/lib/validation";
import { getOrgConfig } from "@/features/school/registry/registry";
import { isMutualMatch } from "@/features/meetups/server/data";
import { buildMatchReason, pairKey } from "@/features/matchReasons/rules";
import { requireMatchReasonsAccess } from "@/features/matchReasons/server/guard";
import {
  getReasonProfiles,
  hideReason,
  isReasonHidden,
} from "@/features/matchReasons/server/data";
import type { MatchReasonResponse } from "@/features/matchReasons/types";

/**
 * "Why you were matched" line between the caller and `?with={userId}`. Built
 * on request from the two profiles; never stored. Anyone who is not a mutual
 * We Match with the caller gets { matched: false }, never a line.
 */
export async function GET(req: NextRequest) {
  try {
    const ctx = await requireMatchReasonsAccess();
    if (ctx instanceof NextResponse) return ctx;

    const other = req.nextUrl.searchParams.get("with");
    if (!isValidClerkUserId(other) || other === ctx.userId) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    if (!(await isMutualMatch(ctx.orgId, ctx.userId, other))) {
      return NextResponse.json({
        matched: false,
        reason: null,
        hidden: false,
      } satisfies MatchReasonResponse);
    }

    if (await isReasonHidden(ctx.userId, other)) {
      return NextResponse.json({
        matched: true,
        reason: null,
        hidden: true,
      } satisfies MatchReasonResponse);
    }

    const profiles = await getReasonProfiles(ctx.orgId, [ctx.userId, other]);
    const { text } = buildMatchReason(profiles[ctx.userId], profiles[other], {
      pairKey: pairKey(ctx.userId, other),
      schoolName: getOrgConfig(ctx.slug)?.branding.wordmark ?? "Mamun",
    });

    return NextResponse.json({
      matched: true,
      reason: text,
      hidden: false,
    } satisfies MatchReasonResponse);
  } catch {
    console.error("[match-reason GET] failed");
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

/** Hide the line for one match. Only changes the caller's own view. */
export async function POST(req: NextRequest) {
  try {
    const ctx = await requireMatchReasonsAccess();
    if (ctx instanceof NextResponse) return ctx;

    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const other = body.otherUserId;
    if (!isValidClerkUserId(other) || other === ctx.userId) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const rate = await checkRateLimit({
      key: `match-reason-hide:${ctx.userId}`,
      limit: 30,
      windowSeconds: 60 * 60,
    });
    if (!rate.allowed) return rateLimitResponse(rate);

    if (!(await isMutualMatch(ctx.orgId, ctx.userId, other))) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await hideReason(ctx.orgId, ctx.userId, other);
    return NextResponse.json({ ok: true });
  } catch {
    console.error("[match-reason POST] failed");
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
