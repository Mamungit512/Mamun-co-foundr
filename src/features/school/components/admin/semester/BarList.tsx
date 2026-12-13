import type { BarRow } from "../lib/reportDisplay";

// Labelled bars, one row each: label, bar, count. The text carries the number;
// the bar is only a picture of it. On a narrow screen the bar drops under the
// label so it keeps its length.
export default function BarList({ rows }: { rows: BarRow[] }) {
  return (
    <ul className="space-y-2.5">
      {rows.map((row) => (
        <li
          key={row.key}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)_5.5rem]"
        >
          <span className="min-w-0 break-words" style={{ color: "var(--ui-text)" }}>
            {row.label}
          </span>
          <span
            className="text-right font-semibold tabular-nums sm:order-3"
            style={{ color: "var(--ui-text)" }}
          >
            {row.countText}
          </span>
          <div
            className="col-span-2 h-2.5 overflow-hidden rounded-full sm:order-2 sm:col-span-1"
            style={{ backgroundColor: "var(--ui-border)" }}
            role="presentation"
          >
            <div
              className="admin-grow-x h-full rounded-full"
              style={{ width: `${row.widthPct}%`, backgroundColor: "var(--org-primary)" }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
