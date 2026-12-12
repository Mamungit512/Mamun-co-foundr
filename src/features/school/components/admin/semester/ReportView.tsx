"use client";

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
  /** Opens the Roster. Leave out to hide the link to student profiles. */
  onViewRoster?: () => void;
};

// The report itself: school logo and title, what was counted, then the story.
// `semester-report` is the hook the print stylesheet uses to save it as a PDF.
export default function ReportView({
  report,
  story,
  logoUrl,
  logoAlt,
  onViewRoster,
}: Props) {
  const range = formatSemesterRange(report.semester);
  const dates =
    report.semester.status === "estimated"
      ? "Estimated dates"
      : "Confirmed dates";

  return (
    <article className="semester-report space-y-6 print:[-webkit-print-color-adjust:exact] print:[print-color-adjust:exact]">
      <div
        className="report-block admin-enter rounded-2xl border p-6 sm:p-8 print:break-inside-avoid"
        style={{
          borderColor: "var(--ui-border)",
          backgroundColor: "var(--ui-surface)",
        }}
      >
        <header
          className="flex items-center gap-4 border-b pb-5"
          style={{ borderColor: "var(--ui-border)" }}
        >
          <span
            className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full"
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
          <div className="min-w-0">
            <p
              className="text-xs font-semibold tracking-widest uppercase"
              style={{ color: "var(--org-primary)" }}
            >
              Semester report
            </p>
            <h2
              className="text-2xl font-semibold tracking-tight"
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
        </header>

        {story ? (
          <div className="mt-6 space-y-6">
            {story.sections.map((section) => (
              <section key={section.key}>
                <h3
                  className="text-xs font-semibold tracking-widest uppercase"
                  style={{ color: "var(--ui-text-muted)" }}
                >
                  {section.heading}
                </h3>
                <p
                  className="mt-1.5 text-base leading-relaxed"
                  style={{ color: "var(--ui-text)" }}
                >
                  {section.sentences.join(" ")}
                </p>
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

        <p
          className="mt-8 border-t pt-4 text-xs"
          style={{
            borderColor: "var(--ui-border)",
            color: "var(--ui-text-subtle)",
          }}
        >
          Generated {formatDay(report.generatedAt)}. Every number comes from the
          school&apos;s own records.
        </p>
      </div>

      {story && (
        <>
          <HeadlineCards report={report} />
          <FunnelSection report={report} />
          <BreakdownSection report={report} />
          <MeetupsSection report={report} />
          {onViewRoster && <ProfilesLink onOpen={onViewRoster} />}
        </>
      )}
    </article>
  );
}
