"use client";

import toast from "react-hot-toast";
import { useHideMatchReason, useMatchReason } from "./useMatchReason";

/**
 * "Why you were matched" for one mutual match. Renders nothing when the flag
 * is off, the two aren't matched, or the viewer hid it.
 *
 * `ph-no-capture` keeps PostHog autocapture from recording the line or the
 * Hide click: the text is built from student profiles and must not leave the
 * system.
 */
export default function MatchReasonLine({
  otherUserId,
  className = "",
}: {
  otherUserId: string;
  className?: string;
}) {
  const { data } = useMatchReason(otherUserId);
  const hide = useHideMatchReason(otherUserId);

  if (!data?.matched || data.hidden) return null;

  return (
    <div
      className={`ph-no-capture rounded-xl border border-[var(--ui-border)] bg-white p-3 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wider text-[var(--ui-text-muted)] uppercase">
            Why you matched
          </p>
          <p className="mt-1 text-sm text-[var(--ui-text)]">{data.reason}</p>
        </div>
        <button
          type="button"
          onClick={() =>
            hide.mutate(undefined, {
              onError: () => toast.error("Something went wrong. Please try again."),
            })
          }
          disabled={hide.isPending}
          aria-label="Hide why you matched"
          className="shrink-0 rounded-full px-2 py-1 text-xs font-medium text-[var(--ui-text-muted)] transition hover:bg-[var(--ui-surface)] hover:text-[var(--ui-text)] disabled:opacity-50 cursor-pointer"
        >
          Hide
        </button>
      </div>
    </div>
  );
}
