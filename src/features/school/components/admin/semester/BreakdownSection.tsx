import type { SemesterReport } from "@/features/school/services/reports/semesterMath";
import { barRows } from "../lib/reportDisplay";
import BarList from "./BarList";
import SectionCard from "./SectionCard";

const note = (text: string) => (
  <p className="text-sm" style={{ color: "var(--ui-text-muted)" }}>
    {text}
  </p>
);

// Who the founders are: which schools they came from, and technical or not.
export default function BreakdownSection({ report }: { report: SemesterReport }) {
  const { technical: t } = report;
  const label = report.semester.label;
  const hasTechnical = t.technical + t.nonTechnical + t.unknown > 0;

  return (
    <div className="grid gap-4 md:grid-cols-2 print:grid-cols-2">
      <SectionCard
        title="Founders by school"
        caption={`Students who finished a profile in ${label}.`}
        index={6}
      >
        {report.schools.length > 0 ? (
          <BarList rows={barRows(report.schools)} />
        ) : (
          note(`No profiles were completed in ${label}.`)
        )}
      </SectionCard>

      <SectionCard
        title="Technical mix"
        caption="Whether founders describe themselves as technical."
        index={7}
      >
        {hasTechnical ? (
          <BarList
            rows={barRows([
              { key: "technical", label: "Technical", count: t.technical },
              { key: "non_technical", label: "Non-technical", count: t.nonTechnical },
              ...(t.unknown > 0
                ? [{ key: "unknown", label: "Not stated", count: t.unknown }]
                : []),
            ])}
          />
        ) : (
          note(`No profiles were completed in ${label}.`)
        )}
      </SectionCard>
    </div>
  );
}
