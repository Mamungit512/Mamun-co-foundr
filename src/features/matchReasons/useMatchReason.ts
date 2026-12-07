import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@clerk/nextjs";
import { useSchool } from "@/features/school/components/SchoolContext";
import { getMatchReason, hideMatchReason } from "./matchReasonService";
import type { MatchReasonResponse } from "./types";

/**
 * Queries are off when the school's flag is off, so a school without the
 * feature never makes a request.
 */

async function tokenOrThrow(getToken: () => Promise<string | null> | undefined) {
  const token = await getToken();
  if (!token) throw new Error("No authentication token");
  return token;
}

/** The "why you were matched" line with this person, if they are a mutual match. */
export function useMatchReason(otherUserId: string) {
  const { session } = useSession();
  const { features } = useSchool();

  return useQuery({
    queryKey: ["match-reason", otherUserId],
    queryFn: async () =>
      getMatchReason({
        token: await tokenOrThrow(() => session?.getToken()),
        withUserId: otherUserId,
      }),
    enabled: features.matchReasons && !!session && !!otherUserId,
    staleTime: 5 * 60 * 1000,
  });
}

/** Hide the line for this match, for the viewer only. */
export function useHideMatchReason(otherUserId: string) {
  const { session } = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () =>
      hideMatchReason({
        token: await tokenOrThrow(() => session?.getToken()),
        otherUserId,
      }),
    onSuccess: () => {
      queryClient.setQueryData<MatchReasonResponse>(["match-reason", otherUserId], {
        matched: true,
        reason: null,
        hidden: true,
      });
    },
  });
}
