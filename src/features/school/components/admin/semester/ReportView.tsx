"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { FaCalendarAlt } from "react-icons/fa";
import { formatDay, formatSemesterRange } from "@/lib/semesters";
import type { SemesterReport } from "@/features/school/services/reports/semesterMath";
import type { SemesterStory } from "@/features/school/services/reports/semesterStory";
import AdminEmptyState from "../ui/AdminEmptyState";
import BreakdownSection from "./BreakdownSection";
import FunnelSection from "./FunnelSection";
import HeadlineCards from "./HeadlineCards";
import MeetupsSection from "./MeetupsSection";
import ProfilesLink from "./ProfilesLink";

type Props = {
  report: SemesterReport;
  /** Null when nothing happened in the semester. */
  story: SemesterStory | null;
  logoUrl: string;
  logoAlt: string;
  /** Buttons for the header, such as Save as PDF. Never printed or saved. */
  actions?: ReactNode;
  /** Opens the Roster. Leave out to hide the link to student profiles. */
  onViewRoster?: () => void;
};

const rule = { borderColor: "var(--ui-border)" };

// The report itself, laid out as one page: school mark and title with the
// actions on the right, the story, then the numbers, then who and where.
// `semester-report` is what Save as PDF draws, and the hook for the print
// stylesheet. `report-block` marks what must not split across pages.
export default function ReportView({
  report,
  story,
  logoUrl,
  logoAlt,
  actions,
  onViewRoster,
}: Props) {
  const range = formatSemesterRange(report.semester);
  const dates =
    report.semester.status === "estimated"
      ? "Estimated dates"
      : "Confirmed dates";

  return (
    <article className="semester-report print:[-webkit-print-color-adjust:exact] print:[print-color-adjust:exact]">
      <div
        className="space-y-8 rounded-2xl border p-5 sm:p-8 print:rounded-none print:border-0 print:p-0"
        style={{ ...rule, backgroundColor: "var(--ui-bg)" }}
      >
        <div className="report-block admin-enter print:break-inside-avoid">
          <header
            className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b-2 pb-5"
            style={{ borderBottomColor: "var(--org-primary)" }}
          >
            <span
              className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl"
              style={{ backgroundColor: "var(--org-primary)" }}
            >
              <Image
                src={logoUrl}
                alt={logoAlt}
                width={80}
                height={80}
                className="h-3/5 w-3/5 object-contain"
              />
            </span>
            <div className="min-w-0 flex-1 basis-60 border-l pl-4" style={rule}>
              <p
                className="text-xs font-semibold tracking-widest uppercase"
                style={{ color: "var(--org-primary)" }}
              >
                Semester report
              </p>
              <h2
                className="text-2xl font-semibold tracking-tight text-balance"
                style={{ color: "var(--ui-text)" }}
              >
                {story?.title ?? report.semester.label}
              </h2>
              <p
                className="mt-0.5 text-sm"
                style={{ color: "var(--ui-text-muted)" }}
              >
                Counted {range} · {dates}
                {report.inProgress ? " · Semester still running" : ""}
              </p>
            </div>
            {actions && (
              <div
                className="flex shrink-0 items-center gap-2 print:hidden"
                data-html2canvas-ignore
              >
                {actions}
              </div>
            )}
          </header>

          {story ? (
            <div
              className="mt-6 space-y-2 rounded-xl border-l-4 px-5 py-4 text-[15px] leading-relaxed text-pretty"
              style={{
                borderLeftColor: "var(--org-primary)",
                backgroundColor: "var(--ui-surface-active)",
                color: "var(--ui-text)",
              }}
            >
              {story.sections.map((section) => (
                <section key={section.key}>
                  <h3
                    className="mr-2 inline text-xs font-semibold tracking-widest uppercase"
                    style={{ color: "var(--ui-text-muted)" }}
                  >
                    {section.heading}
                  </h3>
                  <span>{section.sentences.join(" ")}</span>
                </section>
              ))}
            </div>
          ) : (
            <AdminEmptyState
              icon={FaCalendarAlt}
              title={`No activity in ${report.semester.label} yet`}
              hint={`Nobody signed up, matched or proposed a meetup between ${range}. Pick another semester to see its report.`}
            />
          )}
        </div>

        {story && (
          <>
            <HeadlineCards report={report} />
            <FunnelSection report={report} />
            <div className="grid gap-8 md:grid-cols-2 print:grid-cols-2">
              <BreakdownSection report={report} />
              <MeetupsSection report={report} />
            </div>
          </>
        )}

        <footer
          className="report-block space-y-4 border-t pt-4 print:break-inside-avoid"
          style={rule}
        >
          <p className="text-xs" style={{ color: "var(--ui-text-subtle)" }}>
            Generated {formatDay(report.generatedAt)}. Every number comes from
            the school&apos;s own records.
          </p>
          {story && onViewRoster && <ProfilesLink onOpen={onViewRoster} />}
        </footer>
      </div>
    </article>
  );
}
