import type { ReactNode } from "react";
import {
  adminCard,
  adminCardStyle,
  staggerStyle,
} from "../ui/AdminStatCard";

type Props = {
  title: string;
  caption?: string;
  index?: number;
  children: ReactNode;
};

// One titled block of the report. `report-block` keeps it from splitting
// across pages when the report is saved as a PDF.
export default function SectionCard({ title, caption, index = 0, children }: Props) {
  return (
    <section
      className={`report-block admin-enter print:break-inside-avoid ${adminCard}`}
      style={{ ...adminCardStyle, ...staggerStyle(index) }}
    >
      <h3
        className="text-base font-semibold"
        style={{ color: "var(--ui-text)" }}
      >
        {title}
      </h3>
      {caption && (
        <p className="mt-1 text-sm" style={{ color: "var(--ui-text-muted)" }}>
          {caption}
        </p>
      )}
      <div className="mt-4">{children}</div>
    </section>
  );
}
