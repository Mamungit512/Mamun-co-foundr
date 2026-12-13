import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ReportsViewSwitch } from "./ReportsTab";

const render = (view: "semester" | "exports") =>
  renderToStaticMarkup(<ReportsViewSwitch view={view} onSelect={() => {}} />);

describe("ReportsViewSwitch", () => {
  it("offers both views, so the CSV exports are always one tap away", () => {
    const html = render("semester");
    expect(html).toContain("Semester report");
    expect(html).toContain("CSV exports");
  });

  it("marks the view on screen as pressed", () => {
    const semester = render("semester");
    expect(semester).toMatch(/aria-pressed="true"[^>]*>Semester report</);
    expect(semester).toMatch(/aria-pressed="false"[^>]*>CSV exports</);

    const exports = render("exports");
    expect(exports).toMatch(/aria-pressed="false"[^>]*>Semester report</);
    expect(exports).toMatch(/aria-pressed="true"[^>]*>CSV exports</);
  });

  it("is left out of a printed report", () => {
    expect(render("semester")).toContain("print:hidden");
  });
});
