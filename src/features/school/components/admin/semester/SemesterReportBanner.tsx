"use client";

import { useEffect, useState } from "react";
import { useSession } from "@clerk/nextjs";
import type { Semester } from "@/lib/semesters";
import {
  AdminPrimaryButton,
  AdminSecondaryButton,
} from "../ui/AdminPageHeader";
import {
  bannerCopy,
  bannerSemester,
  browserStorage,
  dismiss,
  isDismissed,
  type BannerCopy,
} from "../lib/semesterBanner";

type ViewProps = BannerCopy & { onOpen: () => void; onDismiss: () => void };

// The banner as drawn. Hidden when printed: it is for the admin, not the PDF.
export function BannerView({ title, body, action, onOpen, onDismiss }: ViewProps) {
  return (
    <section
      aria-label="Semester report"
      className="admin-enter mb-6 flex flex-col gap-3 rounded-xl border border-l-4 p-4 sm:flex-row sm:items-center sm:justify-between print:hidden"
      style={{
        borderColor: "var(--ui-border)",
        borderLeftColor: "var(--org-primary)",
        backgroundColor: "var(--ui-surface-active)",
      }}
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold" style={{ color: "var(--ui-text)" }}>
          {title}
        </p>
        <p className="mt-0.5 text-sm" style={{ color: "var(--ui-text-muted)" }}>
          {body}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <AdminPrimaryButton onClick={onOpen}>{action}</AdminPrimaryButton>
        <AdminSecondaryButton onClick={onDismiss}>Dismiss</AdminSecondaryButton>
      </div>
    </section>
  );
}

type Props = {
  orgId: string;
  /** Opens the report tab on this semester. */
  onOpen: (semesterId: string) => void;
};

// Offers the report near and after the end of a semester. Quietly shows
// nothing if the semesters cannot be loaded or the admin has dismissed it.
export default function SemesterReportBanner({ orgId, onOpen }: Props) {
  const { session } = useSession();
  const [now] = useState(() => new Date());
  const [semester, setSemester] = useState<Semester | null>(null);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    (async () => {
      try {
        const token = await session.getToken();
        const res = await fetch("/api/school/reports/semester/terms", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const { semesters } = (await res.json()) as { semesters: Semester[] };
        const due = bannerSemester(semesters, now);
        if (due && !isDismissed(browserStorage(), orgId, due.id)) {
          if (!cancelled) setSemester(due);
        }
      } catch {
        // The banner is a convenience. The Semester report tab is still there.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session, orgId, now]);

  if (!semester) return null;

  const forget = () => {
    dismiss(browserStorage(), orgId, semester.id);
    setSemester(null);
  };

  return (
    <BannerView
      {...bannerCopy(semester, now)}
      onOpen={() => {
        // Opening it is the offer taken up, so it is not shown again.
        dismiss(browserStorage(), orgId, semester.id);
        onOpen(semester.id);
      }}
      onDismiss={forget}
    />
  );
}
