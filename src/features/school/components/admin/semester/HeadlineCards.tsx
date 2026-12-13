import { formatCount } from "@/lib/smallCount";
import type { SemesterReport } from "@/features/school/services/reports/semesterMath";
import { changeVs, type Change } from "../lib/reportDisplay";
import { staggerStyle } from "../ui/AdminStatCard";

const ARROWS: Record<Change["direction"], string> = {
  up: "▲",
  down: "▼",
  same: "●",
};

function ChangeLine({ change }: { change: Change | null }) {
  if (!change) return null;
  return (
    <p className="mt-1.5 text-xs" style={{ color: "var(--ui-text-muted)" }}>
      <span aria-hidden="true" className="mr-1.5">
        {ARROWS[change.direction]}
      </span>
      {change.text}
    </p>
  );
}

// The five headline numbers as compact tiles, each with how it moved since last semester when
// there is a last semester to compare to.
export default function HeadlineCards({ report }: { report: SemesterReport }) {
  const m = report.metrics;
  const prev = report.previous;
  const vs = (current: number, before: number | undefined) =>
    changeVs(current, prev && before !== undefined ? before : null, prev?.label ?? "");

  const cards = [
    {
      label: "Signups",
      value: m.signups,
      unit: "students",
      change: vs(m.signups, prev?.metrics.signups),
    },
    {
      label: "Profiles completed",
      value: m.completedProfiles,
      unit: "founders",
      change: vs(m.completedProfiles, prev?.metrics.completedProfiles),
    },
    {
      label: "Active users",
      value: m.activeUsers,
      unit: "students",
      change: vs(m.activeUsers, prev?.metrics.activeUsers),
    },
    {
      label: "Mutual matches",
      value: m.mutualMatches,
      unit: "pairs",
      change: vs(m.mutualMatches, prev?.metrics.mutualMatches),
    },
    {
      label: "Meetups proposed",
      value: m.meetups.proposed,
      unit: undefined,
      change: vs(m.meetups.proposed, prev?.metrics.meetups.proposed),
      detail:
        m.meetups.proposed > 0
          ? `${formatCount(m.meetups.confirmed)} confirmed · ${formatCount(m.meetups.declined)} declined`
          : undefined,
    },
  ];

  return (
    <section className="report-block print:break-inside-avoid">
      <h3 className="flex flex-wrap items-baseline gap-x-2 text-base font-semibold" style={{ color: "var(--ui-text)" }}>
        Headline numbers
        {prev && (
          <span className="text-xs font-normal" style={{ color: "var(--ui-text-muted)" }}>
            Compared with {prev.label}
          </span>
        )}
      </h3>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 print:grid-cols-5">
        {cards.map((card, i) => {
          const valueText = formatCount(card.value);
          return (
            <div
              key={card.label}
              className="admin-enter rounded-xl border px-4 py-3.5"
              style={{
                ...staggerStyle(i),
                borderColor: "var(--ui-border)",
                backgroundColor: "var(--ui-surface)",
              }}
            >
              <p className="text-xs" style={{ color: "var(--ui-text-muted)" }}>
                {card.label}
              </p>
              <p className="mt-1 flex items-baseline gap-1.5">
                <span
                  className={`font-semibold tabular-nums ${
                    valueText.length > 5 ? "text-xl leading-9" : "text-3xl"
                  }`}
                  style={{ color: "var(--ui-text)" }}
                >
                  {valueText}
                </span>
                {card.unit && (
                  <span className="text-xs" style={{ color: "var(--ui-text-muted)" }}>
                    {card.unit}
                  </span>
                )}
              </p>
              {card.detail && (
                <p className="mt-1.5 text-xs" style={{ color: "var(--ui-text-muted)" }}>
                  {card.detail}
                </p>
              )}
              <ChangeLine change={card.change} />
            </div>
          );
        })}
      </div>
    </section>
  );
}
