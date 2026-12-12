import { formatCount } from "@/lib/smallCount";
import type { SemesterReport } from "@/features/school/services/reports/semesterMath";
import { changeVs, type Change } from "../lib/reportDisplay";
import AdminStatCard from "../ui/AdminStatCard";

const ARROWS: Record<Change["direction"], string> = {
  up: "▲",
  down: "▼",
  same: "●",
};

function ChangeLine({ change }: { change: Change | null }) {
  if (!change) return null;
  return (
    <p className="mt-3 text-xs" style={{ color: "var(--ui-text-muted)" }}>
      <span aria-hidden="true" className="mr-1.5">
        {ARROWS[change.direction]}
      </span>
      {change.text}
    </p>
  );
}

// The five headline numbers, each with how it moved since last semester when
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
    <div className="report-block grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 print:break-inside-avoid">
      {cards.map((card, i) => (
        <AdminStatCard
          key={card.label}
          label={card.label}
          index={i}
          value={card.value}
          valueText={formatCount(card.value)}
          unit={card.unit}
        >
          {card.detail && (
            <p className="mt-3 text-sm" style={{ color: "var(--ui-text-muted)" }}>
              {card.detail}
            </p>
          )}
          <ChangeLine change={card.change} />
        </AdminStatCard>
      ))}
    </div>
  );
}
