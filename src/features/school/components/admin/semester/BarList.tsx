import type { BarRow } from "../lib/reportDisplay";
import { AdminBar } from "../ui/AdminStatCard";

// Labelled bars. The text carries the number; the bar is only a picture of it.
export default function BarList({ rows }: { rows: BarRow[] }) {
  return (
    <ul className="space-y-4">
      {rows.map((row) => (
        <li key={row.key}>
          <div className="flex items-baseline justify-between gap-4 text-sm">
            <span style={{ color: "var(--ui-text)" }}>{row.label}</span>
            <span
              className="shrink-0 font-medium tabular-nums"
              style={{ color: "var(--ui-text)" }}
            >
              {row.countText}
            </span>
          </div>
          <AdminBar value={row.widthPct} />
        </li>
      ))}
    </ul>
  );
}
