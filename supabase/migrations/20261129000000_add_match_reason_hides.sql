-- Migration: Add match_reason_hides
-- "Why you were matched" (v1). The explanation line itself is computed on view
-- from existing profile fields and never stored; this table only records that
-- a student hid the line for one match. Nothing existing is altered.
--
-- A hide affects only the student who made it (user_id), for one other student
-- (other_user_id). Rows go away automatically when either profile or the
-- school is deleted.
--
-- Written only by the service-role client in API routes (the same server-only
-- pattern as meetups and admin_exports): RLS on with no policies, grants removed.

CREATE TABLE IF NOT EXISTS "public"."match_reason_hides" (
  "user_id" text NOT NULL
    REFERENCES "public"."profiles" ("user_id") ON DELETE CASCADE,
  "other_user_id" text NOT NULL
    REFERENCES "public"."profiles" ("user_id") ON DELETE CASCADE,
  "organization_id" uuid NOT NULL
    REFERENCES "public"."organizations" ("id") ON DELETE CASCADE,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("user_id", "other_user_id"),
  CONSTRAINT "match_reason_hides_not_self_check" CHECK ("user_id" <> "other_user_id")
);

-- Deleting the other student's profile cascades through this column.
CREATE INDEX IF NOT EXISTS "match_reason_hides_other_user_idx"
  ON "public"."match_reason_hides" ("other_user_id");

ALTER TABLE "public"."match_reason_hides" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "public"."match_reason_hides" FROM PUBLIC, anon, authenticated;
