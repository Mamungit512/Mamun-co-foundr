"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "@clerk/nextjs";
import { FaChevronDown, FaFilePdf } from "react-icons/fa";
import type { Semester } from "@/lib/semesters";
import { createRequestGate } from "@/lib/requestGate";
import { downloadPdf } from "@/lib/downloadPdf";
import type { SemesterReport } from "@/features/school/services/reports/semesterMath";
import { buildSemesterStory } from "@/features/school/services/reports/semesterStory";
import { useSchool } from "@/features/school/components/SchoolContext";
import { adminToast } from "../lib/adminToast";
import { reportBranding } from "../lib/reportBranding";
import { pickInitialSemester } from "../lib/semesterBanner";
import {
  MIN_SPIN_MS,
  PROGRESS_MESSAGES,
  progressIndex,
} from "../lib/semesterReportProgress";
import GenerateButton from "../semester/GenerateButton";
import { AdminPrimaryButton } from "../ui/AdminPageHeader";
import ReportView from "../semester/ReportView";

type State =
  | { phase: "idle" }
  | { phase: "loading"; startedAt: number }
  | { phase: "ready"; report: SemesterReport }
  | { phase: "error" };

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

type Props = {
  /** Opens the Roster, where individual student profiles are. */
  onViewRoster?: () => void;
  /** Goes to the CSV exports. */
  onOpenExports?: () => void;
};

export default function SemesterReportTab({ onViewRoster, onOpenExports }: Props) {
  const { session } = useSession();
  const { config, schoolName } = useSchool();
  // A link (such as the report banner) can ask for a particular semester.
  const requestedSemester = useSearchParams().get("semester");

  const [semesters, setSemesters] = useState<Semester[] | null>(null);
  const [semestersError, setSemestersError] = useState(false);
  const [semesterId, setSemesterId] = useState("");
  const [state, setState] = useState<State>({ phase: "idle" });
  const [elapsed, setElapsed] = useState(0);
  const [saving, setSaving] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);
  // A slow response for a semester the admin has since left must not land on
  // the screen.
  const [gate] = useState(createRequestGate);

  const { logoUrl, logoAlt, orgName } = reportBranding(
    config.branding,
    schoolName,
  );

  const getJson = useCallback(
    async (path: string) => {
      const token = await session?.getToken();
      if (!token) throw new Error("No authentication token");
      const res = await fetch(path, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Request failed");
      return res.json();
    },
    [session],
  );

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    getJson("/api/school/reports/semester/terms")
      .then((data: { semesters: Semester[] }) => {
        if (cancelled) return;
        setSemesters(data.semesters);
        setSemesterId(
          (current) =>
            current || pickInitialSemester(data.semesters, requestedSemester),
        );
      })
      .catch(() => {
        if (!cancelled) setSemestersError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [session, getJson, requestedSemester]);

  // Drives the progress message while the report builds.
  const startedAt = state.phase === "loading" ? state.startedAt : null;
  useEffect(() => {
    if (startedAt === null) return;
    const tick = () => setElapsed(Date.now() - startedAt);
    const timer = setInterval(tick, 150);
    return () => clearInterval(timer);
  }, [startedAt]);

  const generate = async () => {
    if (!semesterId || state.phase === "loading") return;
    const requestId = gate.begin();
    setElapsed(0);
    setState({ phase: "loading", startedAt: Date.now() });
    try {
      // Waiting for the minimum spin alongside the request, not after it, so a
      // slow report is never made slower.
      const [report] = await Promise.all([
        getJson(
          `/api/school/reports/semester?semester=${encodeURIComponent(semesterId)}`,
        ) as Promise<SemesterReport>,
        sleep(MIN_SPIN_MS),
      ]);
      if (!gate.isCurrent(requestId)) return;
      setState({ phase: "ready", report });
    } catch {
      if (!gate.isCurrent(requestId)) return;
      setState({ phase: "error" });
      adminToast.error("Could not build the report. Try again.");
    }
  };

  const selectSemester = (id: string) => {
    gate.cancel();
    setSemesterId(id);
    setState({ phase: "idle" });
  };

  const selected = semesters?.find((s) => s.id === semesterId);
  const report = state.phase === "ready" ? state.report : null;
  const story = useMemo(
    () =>
      report
        ? buildSemesterStory(report, {
            orgName,
            roadmap: config.semesterReport?.roadmap ?? [],
          })
        : null,
    [report, orgName, config.semesterReport],
  );

  const busy = state.phase === "loading";

  const savePdf = async (title: string) => {
    const element =
      reportRef.current?.querySelector<HTMLElement>(".semester-report");
    if (!element || saving) return;
    setSaving(true);
    try {
      await downloadPdf(element, title, ".report-block");
    } catch {
      adminToast.error("Could not save the PDF. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div
        className={`rounded-2xl border print:hidden ${
          report ? "p-4 sm:px-6" : "p-6 sm:p-8"
        }`}
        style={{
          borderColor: "var(--ui-border)",
          backgroundColor: "var(--ui-bg)",
        }}
      >
        <div
          className={
            report
              ? "flex flex-wrap items-center justify-between gap-4"
              : undefined
          }
        >
          <div
            className={`flex items-center gap-3 ${
              report ? "" : "mb-6 justify-center"
            }`}
          >
            <label
              htmlFor="semester-select"
              className="text-sm"
              style={{ color: "var(--ui-text-muted)" }}
            >
              Semester
            </label>
            <div className="relative">
              <select
                id="semester-select"
                name="semester"
                autoComplete="off"
                value={semesterId}
                onChange={(e) => selectSemester(e.target.value)}
                disabled={busy || !semesters?.length}
                className="min-w-40 cursor-pointer appearance-none rounded-lg border py-2 pr-10 pl-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--org-primary)] disabled:cursor-not-allowed disabled:opacity-50"
                style={{
                  borderColor: "var(--ui-border-strong)",
                  backgroundColor: "var(--ui-bg)",
                  color: "var(--ui-text)",
                }}
              >
                {(semesters ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <FaChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-3.5 h-3 w-3 -translate-y-1/2"
                style={{ color: "var(--ui-text-muted)" }}
              />
            </div>
          </div>

          {semestersError ? (
            <p
              className="text-center text-sm"
              role="alert"
              style={{ color: "var(--ui-text-muted)" }}
            >
              Could not load the semesters. Refresh the page to try again.
            </p>
          ) : (
            <GenerateButton
              semesterLabel={selected?.label ?? "semester"}
              logoUrl={logoUrl}
              busy={busy}
              message={PROGRESS_MESSAGES[progressIndex(elapsed)]}
              hasReport={report !== null}
              compact={report !== null}
              disabled={!selected}
              onClick={generate}
            />
          )}
        </div>

        {state.phase === "error" && (
          <p
            className="mt-4 text-center text-sm"
            role="alert"
            style={{ color: "var(--ui-text-muted)" }}
          >
            Something went wrong building the report. Tap the button to try
            again.
          </p>
        )}
      </div>

      {report && onOpenExports && (
        <p
          className="text-sm print:hidden"
          style={{ color: "var(--ui-text-muted)" }}
        >
          Need the raw data?{" "}
          <button
            type="button"
            onClick={onOpenExports}
            className="cursor-pointer touch-manipulation font-medium underline underline-offset-2 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--org-primary)]"
            style={{ color: "var(--org-primary)" }}
          >
            Open the CSV exports
          </button>
          .
        </p>
      )}

      {report && (
        <div ref={reportRef}>
          <ReportView
            report={report}
            story={story}
            logoUrl={logoUrl}
            logoAlt={logoAlt}
            onViewRoster={onViewRoster}
            actions={
              <AdminPrimaryButton
                disabled={saving}
                onClick={() => savePdf(story?.title ?? report.semester.label)}
              >
                <FaFilePdf aria-hidden="true" className="h-3.5 w-3.5" />
                {saving ? "Saving…" : "Save as PDF"}
              </AdminPrimaryButton>
            }
          />
        </div>
      )}
    </div>
  );
}
