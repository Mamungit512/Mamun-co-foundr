"use client";

import Image from "next/image";

type Props = {
  semesterLabel: string;
  /** The school's mark, drawn on its own color. */
  logoUrl: string;
  busy: boolean;
  /** The current progress message, shown while busy. */
  message: string;
  /** A report is already on screen, so tapping again rebuilds it. */
  hasReport: boolean;
  /** A small button beside its label, for when the report is on screen. */
  compact?: boolean;
  disabled?: boolean;
  onClick: () => void;
};

// The school's mark as a button, filled with the school's color. While the report
// builds, a ring turns around it. With reduced motion on, the ring stays still
// and the message carries it.
export default function GenerateButton({
  semesterLabel,
  logoUrl,
  busy,
  message,
  hasReport,
  compact = false,
  disabled = false,
  onClick,
}: Props) {
  const action = hasReport
    ? `Rebuild the ${semesterLabel} report`
    : `Generate the ${semesterLabel} report`;

  return (
    <div
      className={
        compact
          ? "flex items-center gap-3"
          : "flex flex-col items-center text-center"
      }
    >
      <button
        type="button"
        onClick={onClick}
        disabled={disabled || busy}
        aria-label={action}
        aria-busy={busy}
        className={`group relative shrink-0 cursor-pointer touch-manipulation rounded-full transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98] disabled:cursor-not-allowed disabled:hover:scale-100 focus-visible:outline-2 focus-visible:outline-[color:var(--org-primary)] ${
          compact
            ? "h-12 w-12 focus-visible:outline-offset-2"
            : "h-36 w-36 focus-visible:outline-offset-4"
        }`}
      >
        <span
          aria-hidden="true"
          className={`absolute inset-0 rounded-full border-[color:var(--org-primary)]/25 ${
            compact ? "border-2" : "border-4"
          } ${
            busy
              ? "border-t-[color:var(--org-primary)] motion-safe:animate-spin"
              : "group-hover:border-[color:var(--org-primary)]/50"
          }`}
        />
        <span
          className={`absolute flex items-center justify-center overflow-hidden rounded-full ${
            compact ? "inset-1" : "inset-3"
          }`}
          style={{ backgroundColor: "var(--org-primary)" }}
        >
          {/* Empty alt: the button already says what it does. */}
          <Image
            src={logoUrl}
            alt=""
            width={96}
            height={96}
            className="h-3/5 w-3/5 object-contain"
          />
        </span>
      </button>

      {compact ? (
        <p
          className="text-sm font-semibold"
          style={{ color: "var(--ui-text)" }}
        >
          {busy ? message : "Generate again"}
        </p>
      ) : (
        <>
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
        </>
      )}
      {/* Announced to screen readers as the steps change. */}
      <span role="status" aria-live="polite" className="sr-only">
        {busy ? message : ""}
      </span>
    </div>
  );
}
