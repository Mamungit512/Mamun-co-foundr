import type { ReactNode } from "react";
import { staggerStyle } from "../ui/AdminStatCard";

type Props = {
  title: string;
  caption?: string;
  index?: number;
  children: ReactNode;
};

// One titled block of the report. It sits flat on the report's page, with no
// box of its own. `report-block` keeps it from splitting across pages when the
// report is saved as a PDF.
export default function SectionCard({ title, caption, index = 0, children }: Props) {
  return (
    <section
      className="report-block admin-enter print:break-inside-avoid"
      style={staggerStyle(index)}
    >
      <h3
        className="text-base font-semibold text-balance"
        style={{ color: "var(--ui-text)" }}
      >
        {title}
      </h3>
      {caption && (
        <p className="mt-0.5 text-xs text-pretty" style={{ color: "var(--ui-text-muted)" }}>
          {caption}
        </p>
      )}
      <div className="mt-3">{children}</div>
    </section>
  );
}
