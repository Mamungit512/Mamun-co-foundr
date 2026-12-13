"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "@clerk/nextjs";
import { FaCheck, FaDownload, FaSync } from "react-icons/fa";
import type { OrgConnection } from "@/app/api/school/connections/route";
import type { MatchConnection } from "@/app/api/school/match-connections/route";
import { toCsv } from "@/lib/csv";
import { getCurrentCohortLabel } from "@/lib/cohort";
import {
  getAdminTabConfig,
  isTabVisible,
  parseAdminTab,
  parseReportsView,
  type AdminTab,
} from "@/features/school/components/admin/lib/tabConfig";
import {
  toHumanLabel,
  type Student,
} from "@/features/school/components/admin/lib/types";
import type { RetentionOverview } from "@/app/api/school/retention/overview/route";
import { describeFreshness } from "@/features/school/components/admin/lib/freshness";
import { adminToast } from "@/features/school/components/admin/lib/adminToast";
import { useNow } from "@/features/school/components/admin/lib/useNow";
import AdminPageHeader, {
  AdminSecondaryButton,
} from "@/features/school/components/admin/ui/AdminPageHeader";
import AdminTabs from "@/features/school/components/admin/ui/AdminTabs";
import OverviewTab from "@/features/school/components/admin/tabs/OverviewTab";
import RosterTab from "@/features/school/components/admin/tabs/RosterTab";
import ConnectionsTab, {
  type ConnectionsView,
} from "@/features/school/components/admin/tabs/ConnectionsTab";
import SourcesTab from "@/features/school/components/admin/tabs/SourcesTab";
import ReportsTab from "@/features/school/components/admin/tabs/ReportsTab";
import MeetupsTab from "@/features/school/components/admin/tabs/MeetupsTab";
import SemesterReportBanner from "@/features/school/components/admin/semester/SemesterReportBanner";
import { useSchool } from "@/features/school/components/SchoolContext";

export default function SchoolAdminPage() {
  const { session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  // The Meetups tab exists only for schools with meetups switched on.
  const { features, orgId } = useSchool();
  const activeTab = parseAdminTab(tabParam, features);

  // Normalise stale or unknown links (e.g. the retired ?tab=analytics) so the
  // address bar always names the tab on screen.
  useEffect(() => {
    if (tabParam !== null && tabParam !== activeTab) {
      // Keep the rest of the link, such as ?semester=, when only the tab changes.
      const params = new URLSearchParams(searchParams.toString());
      params.set("tab", activeTab);
      router.replace(`?${params.toString()}`, { scroll: false });
    }
  }, [tabParam, activeTab, router, searchParams]);

  const selectTab = (tab: AdminTab) => {
    if (tab !== activeTab) router.push(`?tab=${tab}`, { scroll: false });
  };

  const [students, setStudents] = useState<Student[]>([]);
  const [rosterLoading, setRosterLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [connectionsView, setConnectionsView] =
    useState<ConnectionsView>("matches");

  const [connections, setConnections] = useState<OrgConnection[]>([]);
  const [connectionsLoading, setConnectionsLoading] = useState(false);
  const [connectionsFetched, setConnectionsFetched] = useState(false);

  const [matchConnections, setMatchConnections] = useState<MatchConnection[]>(
    [],
  );
  const [matchesLoading, setMatchesLoading] = useState(false);
  const [matchesFetched, setMatchesFetched] = useState(false);
  const [matchYearFilter, setMatchYearFilter] = useState<string>("");

  const [overview, setOverview] = useState<RetentionOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState(false);

  const [downloadingReport, setDownloadingReport] = useState<string | null>(
    null,
  );

  const fetchStudents = useCallback(async (): Promise<boolean> => {
    if (!session) return false;
    setRosterLoading(true);
    try {
      const token = await session.getToken();
      const res = await fetch("/api/school/students", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Forbidden");
      const data = await res.json();
      setStudents(data.students ?? []);
      return true;
    } catch {
      adminToast.error("Failed to load students.");
      return false;
    } finally {
      setRosterLoading(false);
    }
  }, [session]);

  const fetchConnections = useCallback(async (): Promise<boolean> => {
    if (!session) return false;
    setConnectionsLoading(true);
    try {
      const token = await session.getToken();
      const res = await fetch("/api/school/connections", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Forbidden");
      const data = await res.json();
      setConnections(data.connections ?? []);
      return true;
    } catch {
      adminToast.error("Failed to load connections.");
      return false;
    } finally {
      setConnectionsLoading(false);
      setConnectionsFetched(true);
    }
  }, [session]);

  const fetchMatchConnections = useCallback(async (): Promise<boolean> => {
    if (!session) return false;
    setMatchesLoading(true);
    try {
      const token = await session.getToken();
      const res = await fetch("/api/school/match-connections", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Forbidden");
      const data = await res.json();
      setMatchConnections(data.connections ?? []);
      return true;
    } catch {
      adminToast.error("Failed to load match connections.");
      return false;
    } finally {
      setMatchesLoading(false);
      setMatchesFetched(true);
    }
  }, [session]);

  const fetchOverview = useCallback(async () => {
    if (!session) return;
    setOverviewLoading(true);
    setOverviewError(false);
    try {
      const token = await session.getToken();
      const res = await fetch("/api/school/retention/overview", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed");
      setOverview(await res.json());
    } catch {
      setOverviewError(true);
    } finally {
      setOverviewLoading(false);
    }
  }, [session]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  // Overview is the landing tab and feeds the Connections badge, so it loads
  // up front rather than on first visit.
  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  // Clears the cached Clerk accounts, then reloads. A 429 just means the data
  // was refreshed in the last minute, so we still reload what is there.
  const [refreshingRetention, setRefreshingRetention] = useState(false);
  const [refreshDone, setRefreshDone] = useState(false);
  const [ghostRefreshKey, setGhostRefreshKey] = useState(0);

  // The check mark on Refresh is a moment, not a state.
  useEffect(() => {
    if (!refreshDone) return;
    const timer = setTimeout(() => setRefreshDone(false), 1500);
    return () => clearTimeout(timer);
  }, [refreshDone]);

  const refreshRetention = async () => {
    if (!session) return;
    setRefreshingRetention(true);
    let outcome: "ok" | "throttled" | "failed" = "failed";
    try {
      const token = await session.getToken();
      const res = await fetch("/api/school/retention/refresh", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      outcome = res.ok ? "ok" : res.status === 429 ? "throttled" : "failed";
    } catch {
      // Fall through: reloading is still correct, just possibly not fresher.
    }
    setGhostRefreshKey((k) => k + 1);
    await fetchOverview();
    setRefreshingRetention(false);
    if (outcome === "ok") {
      setRefreshDone(true);
      adminToast.success("Cohort numbers updated");
    } else if (outcome === "throttled") {
      adminToast.success("Already up to date");
    } else {
      adminToast.error("Could not refresh. Showing the last numbers.");
    }
  };

  useEffect(() => {
    if (activeTab === "connections" && !matchesFetched) fetchMatchConnections();
    if (activeTab === "connections" && !connectionsFetched) fetchConnections();
  }, [
    activeTab,
    matchesFetched,
    connectionsFetched,
    fetchMatchConnections,
    fetchConnections,
  ]);

  const matchYears = useMemo(
    () =>
      Array.from(
        new Set(
          matchConnections.map((c) => new Date(c.matched_at).getFullYear()),
        ),
      ).sort((a, b) => b - a),
    [matchConnections],
  );

  const filteredMatchConnections = useMemo(
    () =>
      matchYearFilter
        ? matchConnections.filter(
            (c) =>
              new Date(c.matched_at).getFullYear().toString() ===
              matchYearFilter,
          )
        : matchConnections,
    [matchConnections, matchYearFilter],
  );

  const handleDelete = async (userId: string, name: string) => {
    if (
      !confirm(
        `Permanently delete ${name}'s account and all their data? This cannot be undone.`,
      )
    )
      return;

    setDeletingId(userId);
    try {
      const token = await session?.getToken();
      const res = await fetch(
        `/api/delete-profile?targetUserId=${encodeURIComponent(userId)}`,
        { method: "DELETE", headers: { Authorization: `Bearer ${token}` } },
      );
      if (!res.ok) throw new Error("Delete failed");
      setStudents((prev) => prev.filter((s) => s.user_id !== userId));
      adminToast.success(`${name}'s account has been deleted.`);
    } catch {
      adminToast.error("Failed to delete account.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleExportCSV = () => {
    const headers = [
      "user_id",
      "first_name",
      "last_name",
      "title",
      "education",
      "city",
      "country",
      "is_technical",
      "joined",
    ];
    const rows = students
      .filter((s) => !s.deleted_at)
      .map((s) => [
        s.user_id,
        s.first_name,
        s.last_name,
        s.title ?? "",
        toHumanLabel(s.education) ?? "",
        s.city,
        s.country,
        s.is_technical ? "yes" : "no",
        new Date(s.created_at).toLocaleDateString(),
      ]);
    const csv = toCsv([headers, ...rows]);
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `students-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    adminToast.success(
      `Exported ${rows.length} ${rows.length === 1 ? "student" : "students"}`,
    );
  };

  // Authenticated blob download for the on-demand report endpoints (they
  // require the Bearer token, so a plain <a href> won't work).
  const downloadReport = async (path: string) => {
    setDownloadingReport(path);
    try {
      const token = await session?.getToken();
      const res = await fetch(path, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        res.headers.get("Content-Disposition")?.match(/filename="(.+)"/)?.[1] ??
        "report.csv";
      a.click();
      URL.revokeObjectURL(url);
      adminToast.success("Report downloaded");
    } catch {
      adminToast.error("Export failed.");
    } finally {
      setDownloadingReport(null);
    }
  };

  const activeStudents = students.filter((s) => !s.deleted_at);

  const tabConfig = getAdminTabConfig(activeTab);
  const now = useNow();
  const freshness = overview
    ? describeFreshness(
        overview.freshness.fetchedAt,
        overview.freshness.staleAfterSeconds,
        now,
      )
    : null;
  const freshnessText = freshness
    ? `Clerk data fetched ${freshness.label}${freshness.stale ? ", older than expected" : ""}`
    : null;
  const subtitle =
    activeTab === "overview"
      ? [getCurrentCohortLabel(), freshnessText].filter(Boolean).join(" · ")
      : activeTab === "sources"
        ? [tabConfig.subtitle, freshnessText].filter(Boolean).join(" ")
        : tabConfig.subtitle;

  const refreshConnections = async () => {
    const [matchesOk, conversationsOk] = await Promise.all([
      fetchMatchConnections(),
      fetchConnections(),
    ]);
    if (matchesOk && conversationsOk) adminToast.success("Connections updated");
  };

  const refreshStudents = async () => {
    if (await fetchStudents()) adminToast.success("Roster updated");
  };

  const spin = (busy: boolean) => `h-3 w-3 ${busy ? "animate-spin" : ""}`;
  const liveStatus =
    (activeTab === "overview" || activeTab === "sources") && freshness
      ? freshness.stale
        ? "stale"
        : "fresh"
      : undefined;

  const actions =
    activeTab === "roster" ? (
      <>
        <AdminSecondaryButton
          onClick={refreshStudents}
          disabled={rosterLoading}
        >
          <FaSync className={spin(rosterLoading)} />
          Refresh
        </AdminSecondaryButton>
        <AdminSecondaryButton
          onClick={handleExportCSV}
          disabled={activeStudents.length === 0}
        >
          <FaDownload className="h-3 w-3" />
          Export CSV
        </AdminSecondaryButton>
      </>
    ) : activeTab === "connections" ? (
      <AdminSecondaryButton
        onClick={refreshConnections}
        disabled={matchesLoading || connectionsLoading}
      >
        <FaSync className={spin(matchesLoading || connectionsLoading)} />
        Refresh
      </AdminSecondaryButton>
    ) : activeTab === "overview" || activeTab === "sources" ? (
      <AdminSecondaryButton
        onClick={refreshRetention}
        disabled={refreshingRetention}
      >
        {refreshDone && !refreshingRetention ? (
          <FaCheck
            className="h-3 w-3"
            style={{ color: "var(--org-primary)" }}
          />
        ) : (
          <FaSync className={spin(refreshingRetention)} />
        )}
        Refresh
      </AdminSecondaryButton>
    ) : null;

  // The semester report is printed on its own, without the admin around it.
  const printingReport =
    activeTab === "reports" &&
    parseReportsView(searchParams.get("view")) === "semester";

  return (
    <div
      className={`admin-root mx-auto w-full max-w-6xl p-4 pt-8 ${
        printingReport ? "print:max-w-none print:p-0" : ""
      }`}
    >
      {!printingReport && (
        <SemesterReportBanner
          orgId={orgId}
          onOpen={(semesterId) =>
            router.push(
              `?tab=reports&semester=${encodeURIComponent(semesterId)}`,
              { scroll: false },
            )
          }
        />
      )}

      <div className={printingReport ? "print:hidden" : undefined}>
        <AdminPageHeader
          title={tabConfig.title}
          subtitle={subtitle}
          liveStatus={liveStatus}
          actions={actions}
        />

        <AdminTabs
          activeTab={activeTab}
          onSelect={selectTab}
          features={features}
          counts={{
            roster: activeStudents.length,
            connections: overview?.connections.connections,
          }}
        />
      </div>

      <div key={activeTab} className="admin-view">
        {activeTab === "overview" && (
          <OverviewTab
            data={overview}
            loading={overviewLoading}
            error={overviewError}
            onRetry={fetchOverview}
            onViewSources={
              isTabVisible("sources") ? () => selectTab("sources") : undefined
            }
          />
        )}

        {activeTab === "roster" && (
          <RosterTab
            rosterLoading={rosterLoading}
            activeStudents={activeStudents}
            deletingId={deletingId}
            handleDelete={handleDelete}
          />
        )}

        {activeTab === "connections" && (
          <ConnectionsTab
            connectionsView={connectionsView}
            setConnectionsView={setConnectionsView}
            connections={connections}
            connectionsLoading={connectionsLoading}
            matchConnections={matchConnections}
            matchesLoading={matchesLoading}
            matchYearFilter={matchYearFilter}
            setMatchYearFilter={setMatchYearFilter}
            matchYears={matchYears}
            filteredMatchConnections={filteredMatchConnections}
          />
        )}

        {activeTab === "meetups" && <MeetupsTab />}

        {activeTab === "sources" && (
          <SourcesTab
            data={overview}
            loading={overviewLoading}
            error={overviewError}
            onRetry={fetchOverview}
            downloadingReport={downloadingReport}
            downloadReport={downloadReport}
            refreshKey={ghostRefreshKey}
          />
        )}

        {activeTab === "reports" && (
          <ReportsTab
            downloadingReport={downloadingReport}
            downloadReport={downloadReport}
            onViewRoster={() => selectTab("roster")}
          />
        )}
      </div>
    </div>
  );
}
