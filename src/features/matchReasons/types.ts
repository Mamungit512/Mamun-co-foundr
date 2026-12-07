/**
 * GET /api/match-reason?with={userId}. Not matched: nothing. Hidden by the
 * caller: no line is built or sent.
 */
export type MatchReasonResponse =
  | { matched: false; reason: null; hidden: false }
  | { matched: true; reason: null; hidden: true }
  | { matched: true; reason: string; hidden: false };
