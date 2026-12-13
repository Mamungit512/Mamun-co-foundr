"use client";

import { FaFilePdf } from "react-icons/fa";

type Props = {
  semesterLabel: string;
  busy: boolean;
  /** The current progress message, shown while busy. */
  message: string;
  /** A report is already on screen, so tapping again rebuilds it. */
  hasReport: boolean;
  disabled?: boolean;
  onClick: () => void;
};

// A PDF icon as a button, filled with the school's color. While the report builds, a ring turns around
// it. With reduced motion on, the ring stays still and the message carries it.
export default function GenerateButton({
  semesterLabel,
  busy,
  message,
  hasReport,
  disabled = false,
  onClick,
}: Props) {
  const action = hasReport
    ? `Rebuild the ${semesterLabel} report`
    : `Generate the ${semesterLabel} report`;

  return (
    <div className="flex flex-col items-center text-center">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled || busy}
        aria-label={action}
        aria-busy={busy}
        className="group relative h-36 w-36 cursor-pointer rounded-full transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98] disabled:cursor-not-allowed disabled:hover:scale-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[color:var(--org-primary)]"
      >
        <span
          aria-hidden="true"
          className={`absolute inset-0 rounded-full border-4 border-[color:var(--org-primary)]/25 ${
            busy
              ? "border-t-[color:var(--org-primary)] motion-safe:animate-spin"
              : "group-hover:border-[color:var(--org-primary)]/50"
          }`}
        />
        <span
          className="absolute inset-3 flex items-center justify-center overflow-hidden rounded-full"
          style={{ backgroundColor: "var(--org-primary)" }}
        >
          <FaFilePdf
            aria-hidden="true"
            className="h-1/3 w-1/3 text-white"
          />
        </span>
      </button>

      <h2
        className="mt-5 text-xl font-semibold tracking-tight"
        style={{ color: "var(--ui-text)" }}
      >
        {busy ? message : action}
      </h2>
      <p
        className="mt-1.5 max-w-md text-sm"
        style={{ color: "var(--ui-text-muted)" }}
      >
        {busy
          ? "Hang tight. This only takes a moment."
          : "One tap. It reads this semester's numbers and writes the summary for you."}
      </p>
      {/* Announced to screen readers as the steps change. */}
      <span role="status" aria-live="polite" className="sr-only">
        {busy ? message : ""}
      </span>
    </div>
  );
}
