-- "Why you were matched": baseline connection-to-first-message rate.
-- Run BEFORE turning on MATCH_REASONS_V1_ORGS, and again after, to measure the
-- effect. Read-only. Returns counts only, no student data.
--
-- A "connection" is a mutual We Match: a match_intents row in each direction.
-- matched_at is when the second We Match was sent. A pair counts as messaged
-- if either student sent a message in their two-person conversation within
-- 14 days of matched_at. Pairs matched in the last 14 days are left out, since
-- they haven't had the full window yet. Messages sent before the match (a
-- conversation can start before it) don't count.

WITH org AS (
  SELECT id FROM organizations WHERE slug = 'ut'
),
pairs AS (
  SELECT
    a.from_user_id AS u1,
    a.to_user_id AS u2,
    GREATEST(a.created_at, b.created_at) AS matched_at
  FROM match_intents a
  JOIN match_intents b
    ON b.from_user_id = a.to_user_id
   AND b.to_user_id = a.from_user_id
   AND b.organization_id = a.organization_id
  WHERE a.organization_id = (SELECT id FROM org)
    AND a.from_user_id < a.to_user_id -- each pair once
    -- Optional: limit to one semester, e.g.
    -- AND GREATEST(a.created_at, b.created_at) >= '2026-08-24'
),
two_person_conversations AS (
  SELECT conversation_id
  FROM conversation_participants
  GROUP BY conversation_id
  HAVING count(*) = 2
),
pair_conversations AS (
  SELECT p.u1, p.u2, cp1.conversation_id
  FROM pairs p
  JOIN conversation_participants cp1 ON cp1.user_id = p.u1
  JOIN conversation_participants cp2
    ON cp2.conversation_id = cp1.conversation_id
   AND cp2.user_id = p.u2
  JOIN two_person_conversations t ON t.conversation_id = cp1.conversation_id
),
first_messages AS (
  SELECT p.u1, p.u2, p.matched_at, min(m.created_at) AS first_message_at
  FROM pairs p
  LEFT JOIN pair_conversations pc ON pc.u1 = p.u1 AND pc.u2 = p.u2
  LEFT JOIN messages m
    ON m.conversation_id = pc.conversation_id
   AND m.created_at >= p.matched_at
  GROUP BY p.u1, p.u2, p.matched_at
)
SELECT
  count(*) AS mutual_matches,
  count(*) FILTER (
    WHERE first_message_at <= matched_at + interval '14 days'
  ) AS messaged_within_14_days,
  round(
    100.0 * count(*) FILTER (WHERE first_message_at <= matched_at + interval '14 days')
      / nullif(count(*), 0),
    1
  ) AS first_message_rate_pct,
  round(
    (percentile_cont(0.5) WITHIN GROUP (
      ORDER BY extract(epoch FROM first_message_at - matched_at) / 3600
    ) FILTER (WHERE first_message_at <= matched_at + interval '14 days'))::numeric,
    1
  ) AS median_hours_to_first_message
FROM first_messages
WHERE matched_at <= now() - interval '14 days';
