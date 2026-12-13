"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { parseReportsView, type ReportsView } from "../lib/tabConfig";
import CsvExports from "./CsvExports";
import SemesterReportTab from "./SemesterReportTab";

const VIEWS: { id: ReportsView; label: string }[] = [
  { id: "semester", label: "Semester report" },
  { id: "exports", label: "CSV exports" },
];

type SwitchProps = {
  view: ReportsView;
  onSelect: (view: ReportsView) => void;
};

// Two views on one tab. Always on screen, so the exports are never buried
// under a long report. Left out of the printed report.
export function ReportsViewSwitch({ view, onSelect }: SwitchProps) {
  return (
    <div
      role="group"
      aria-label="Report type"
      className="inline-flex gap-1 rounded-lg border p-1 print:hidden"
      style={{
        borderColor: "var(--ui-border)",
        backgroundColor: "var(--ui-surface)",
      }}
    >
      {VIEWS.map(({ id, label }) => {
        const active = id === view;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(id)}
            className={`cursor-pointer touch-manipulation rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--org-primary)] ${
              active
                ? "text-[color:var(--ui-text)] shadow-sm"
                : "text-[color:var(--ui-text-muted)] hover:text-[color:var(--ui-text)]"
            }`}
            style={{ backgroundColor: active ? "var(--ui-bg)" : "transparent" }}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

type Props = {
  downloadingReport: string | null;
  downloadReport: (path: string) => void;
  /** Opens the Roster, where individual student profiles are. */
  onViewRoster?: () => void;
};

export default function ReportsTab({
  downloadingReport,
  downloadReport,
  onViewRoster,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const view = parseReportsView(searchParams.get("view"));

  const selectView = (next: ReportsView) => {
    if (next === view) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", "reports");
    // The semester view is the default, so it needs no param.
    if (next === "exports") params.set("view", "exports");
    else params.delete("view");
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="space-y-6">
      <ReportsViewSwitch view={view} onSelect={selectView} />
      {view === "exports" ? (
        <CsvExports
          downloadingReport={downloadingReport}
          downloadReport={downloadReport}
          onOpenSemesterReport={() => selectView("semester")}
        />
      ) : (
        <SemesterReportTab
          onViewRoster={onViewRoster}
          onOpenExports={() => selectView("exports")}
        />
      )}
    </div>
  );
}
