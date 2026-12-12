import type { SemesterReport } from "@/features/school/services/reports/semesterMath";
import { barRows } from "../lib/reportDisplay";
import BarList from "./BarList";
import SectionCard from "./SectionCard";

export default function FunnelSection({ report }: { report: SemesterReport }) {
  return (
    <SectionCard
      title="From signup to meetup"
      caption={`Each step counts the students who did it during ${report.semester.label}. Students who joined earlier can appear in later steps.`}
      index={5}
    >
      <BarList rows={barRows(report.funnel)} />
    </SectionCard>
  );
}
