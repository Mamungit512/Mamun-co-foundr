import { getCurrentCohortLabel } from "@/lib/cohort";

export default function CohortBadge() {
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-full border-2 border-[#D6CBEB] bg-[#EEE8F7] px-3 py-1 text-[10px] font-semibold tracking-wide text-[#5B3E96] uppercase">
      {getCurrentCohortLabel()}
    </span>
  );
}
