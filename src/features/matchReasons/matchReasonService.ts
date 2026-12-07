import type { MatchReasonResponse } from "./types";

async function request<T>(
  url: string,
  token: string,
  init?: { method: "POST"; body: unknown },
): Promise<T> {
  const res = await fetch(url, {
    method: init?.method ?? "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init ? { "Content-Type": "application/json" } : {}),
    },
    body: init ? JSON.stringify(init.body) : undefined,
  });
  if (!res.ok) throw new Error("Something went wrong. Please try again.");
  return (await res.json()) as T;
}

export function getMatchReason({
  token,
  withUserId,
}: {
  token: string;
  withUserId: string;
}): Promise<MatchReasonResponse> {
  return request(`/api/match-reason?with=${encodeURIComponent(withUserId)}`, token);
}

export function hideMatchReason({
  token,
  otherUserId,
}: {
  token: string;
  otherUserId: string;
}): Promise<{ ok: true }> {
  return request("/api/match-reason", token, { method: "POST", body: { otherUserId } });
}
