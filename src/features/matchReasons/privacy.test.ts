import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

/**
 * Static guardrails for "why you were matched". The line is built from student
 * profiles, so it must stay on our servers: no analytics, no error reporting,
 * no logging of profile data, and only the three allowed fields are ever read.
 * These read the source, so a future edit that breaks a guarantee fails here
 * instead of in production.
 */

const SRC = path.resolve(__dirname, "../..");
const rel = (p: string) => path.relative(SRC, p);

function walk(target: string): string[] {
  const full = path.resolve(SRC, target);
  if (!fs.existsSync(full)) return [];
  if (fs.statSync(full).isFile()) return [full];
  return fs.readdirSync(full, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(full, e.name);
    return e.isDirectory() ? walk(rel(p)) : [p];
  });
}

const isSource = (f: string) => /\.(ts|tsx)$/.test(f) && !/\.test\.(ts|tsx)$/.test(f);

const FEATURE_FILES = [
  ...walk("features/matchReasons"),
  ...walk("app/api/match-reason"),
].filter(isSource);

const read = (f: string) => fs.readFileSync(f, "utf8");

// Comments may describe the guarantees. Only code counts.
const code = (f: string) =>
  read(f)
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");

describe("the guard test sees the feature", () => {
  it("found the files it is meant to audit", () => {
    expect(FEATURE_FILES.map(rel)).toEqual(
      expect.arrayContaining([
        "features/matchReasons/rules.ts",
        "features/matchReasons/server/data.ts",
        "features/matchReasons/MatchReasonLine.tsx",
        "app/api/match-reason/route.ts",
      ]),
    );
  });
});

describe("no analytics or error reporting", () => {
  it.each(FEATURE_FILES.map((f) => [rel(f), f]))("%s has none", (_name, file) => {
    expect(code(file as string)).not.toMatch(
      /posthog|trackEvent|captureException|sentry|@vercel\/analytics|\bgtag\b|mixpanel|segment/i,
    );
  });

  it("keeps PostHog autocapture off the line and the Hide button", () => {
    expect(read(path.join(SRC, "features/matchReasons/MatchReasonLine.tsx"))).toMatch(
      /className=\{`ph-no-capture /,
    );
  });
});

describe("logging", () => {
  const calls = FEATURE_FILES.flatMap((file) =>
    read(file)
      .split("\n")
      .map((line, i) => ({ file: rel(file), line: i + 1, text: line.trim() }))
      .filter((l) => /console\.(log|info|debug|warn|error)\(/.test(l.text)),
  );

  it("logs only fixed strings: never the line, a profile or an error object", () => {
    expect(calls.length).toBeGreaterThan(0);
    for (const c of calls) {
      expect(c.text, `${c.file}:${c.line}`).toMatch(/^console\.(error|warn)\("[^"$]*"\);?$/);
    }
  });
});

describe("only the allowed fields are read", () => {
  const data = code(path.join(SRC, "features/matchReasons/server/data.ts"));

  it("selects exactly the three allowed fields from profile tables", () => {
    const selects = [...data.matchAll(/\.select\("([^"]*)"\)/g)].map((m) => m[1]);
    expect(selects).toEqual([
      "user_id, intent, sector_interests",
      "user_id, archetype",
      "user_id",
    ]);
  });

  it("never mentions free-text or sensitive columns", () => {
    for (const file of FEATURE_FILES) {
      expect(code(file), rel(file)).not.toMatch(
        /personal_intro|personalIntro|startup_|experience|accomplishments|\btitle\b|gender|birthdate|priority_areas|hobbies|\binterests\b/,
      );
    }
  });
});

describe("one door to the table", () => {
  it("only the data file touches match_reason_hides", () => {
    const offenders = walk(".")
      .filter(isSource)
      .filter((f) => /["']match_reason_hides["']/.test(read(f)))
      .map(rel);
    expect(offenders).toEqual(["features/matchReasons/server/data.ts"]);
  });

  it("never stores the line itself: the only write is a hide flag", () => {
    const data = code(path.join(SRC, "features/matchReasons/server/data.ts"));
    expect(data).not.toMatch(/\.(insert|update)\(/);
    const upserts = [...data.matchAll(/\.upsert\(\s*\{([^}]*)\}/g)].map((m) =>
      m[1].split(",").map((kv) => kv.split(":")[0].trim()).filter(Boolean),
    );
    expect(upserts).toEqual([["user_id", "other_user_id", "organization_id"]]);
  });
});
