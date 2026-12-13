import { AdminSecondaryButton } from "../ui/AdminPageHeader";

// A way through to individual student profiles. Hidden when printed: a PDF
// cannot follow a button, and the report is for forwarding.
export default function ProfilesLink({ onOpen }: { onOpen: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
      <p className="text-sm" style={{ color: "var(--ui-text-muted)" }}>
        This report shows totals only. Individual student profiles are in the
        Roster.
      </p>
      <AdminSecondaryButton onClick={onOpen}>Open the Roster</AdminSecondaryButton>
    </div>
  );
}
