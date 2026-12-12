import { formatCount } from "@/lib/smallCount";
import type { SemesterReport } from "@/features/school/services/reports/semesterMath";
import {
  acceptancePercent,
  spotsToShow,
} from "@/features/school/services/reports/reportRules";
import SectionCard from "./SectionCard";

const MAX_SPOTS = 5;

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs" style={{ color: "var(--ui-text-muted)" }}>
        {label}
      </dt>
      <dd
        className="mt-1 text-lg font-semibold tabular-nums"
        style={{ color: "var(--ui-text)" }}
      >
        {value}
      </dd>
    </div>
  );
}

export default function MeetupsSection({ report }: { report: SemesterReport }) {
  const m = report.metrics.meetups;
  const rate = acceptancePercent(m);
  const spots = spotsToShow(m, report.topLocations, MAX_SPOTS);
  const muted = { color: "var(--ui-text-muted)" };

  if (m.proposed === 0) {
    return (
      <SectionCard title="Campus meetups" index={8}>
        <p className="text-sm" style={muted}>
          No meetups were proposed in {report.semester.label}.
        </p>
      </SectionCard>
    );
  }

  return (
    <SectionCard
      title="Campus meetups"
      caption="Meetups students proposed to a match, and what became of them."
      index={8}
    >
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Figure label="Proposed" value={formatCount(m.proposed)} />
        <Figure label="Confirmed" value={formatCount(m.confirmed)} />
        <Figure label="Declined" value={formatCount(m.declined)} />
        <Figure label="Waiting for an answer" value={formatCount(m.pending)} />
      </dl>

      <p className="mt-4 text-sm" style={muted}>
        {rate !== null
          ? `${rate}% of the meetups that got an answer were accepted.`
          : "There are not enough answered meetups yet to show an acceptance rate."}
      </p>

      {spots.length > 0 ? (
        <table className="mt-5 w-full text-sm">
          <caption className="sr-only">Most-used campus spots</caption>
          <thead>
            <tr className="text-left text-xs" style={muted}>
              <th className="pb-2 font-medium">Campus spot</th>
              <th className="pb-2 text-right font-medium">Proposed</th>
              <th className="pb-2 text-right font-medium">Confirmed</th>
            </tr>
          </thead>
          <tbody>
            {spots.map((spot) => (
              <tr
                key={spot.name}
                className="border-t"
                style={{ borderColor: "var(--ui-border)", color: "var(--ui-text)" }}
              >
                <td className="py-2 pr-4">{spot.name}</td>
                <td className="py-2 text-right tabular-nums">
                  {formatCount(spot.proposed)}
                </td>
                <td className="py-2 text-right tabular-nums">
                  {formatCount(spot.confirmed)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="mt-5 text-sm" style={muted}>
          Campus spots are listed once there are at least 5 meetups.
        </p>
      )}
    </SectionCard>
  );
}
