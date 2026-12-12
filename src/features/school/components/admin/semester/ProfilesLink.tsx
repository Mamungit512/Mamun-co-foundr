import { AdminSecondaryButton } from "../ui/AdminPageHeader";
import SectionCard from "./SectionCard";

// A way through to individual student profiles. Hidden when printed: a PDF
// cannot follow a button, and the report is for forwarding.
export default function ProfilesLink({ onOpen }: { onOpen: () => void }) {
  return (
    <div className="print:hidden">
      <SectionCard
        title="Student profiles"
        caption="This report shows totals only. Individual student profiles are in the Roster."
        index={9}
      >
        <AdminSecondaryButton onClick={onOpen}>Open the Roster</AdminSecondaryButton>
      </SectionCard>
    </div>
  );
}
