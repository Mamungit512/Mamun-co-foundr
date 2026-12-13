import { describe, expect, it, vi } from "vitest";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BannerView } from "./SemesterReportBanner";

const copy = {
  title: "Your Fall 2026 report is ready",
  body: "See how the semester went, then save it as a PDF to forward.",
  action: "Open the report",
};

// Finds the element whose only child is `label`, so a click handler can be
// checked without a browser.
function findByLabel(node: ReactNode, label: string): ReactElement<{ onClick?: () => void }> | null {
  if (!isValidElement(node)) return null;
  const el = node as ReactElement<{ children?: ReactNode; onClick?: () => void }>;
  if (el.props.children === label) return el;
  const kids = Array.isArray(el.props.children) ? el.props.children : [el.props.children];
  for (const kid of kids) {
    const found = findByLabel(kid, label);
    if (found) return found;
  }
  return null;
}

describe("BannerView", () => {
  const view = (over = {}) =>
    BannerView({ ...copy, onOpen: () => {}, onDismiss: () => {}, ...over });
  const html = renderToStaticMarkup(view());

  it("says the report is ready and offers to open it", () => {
    expect(html).toContain("Your Fall 2026 report is ready");
    expect(html).toContain("save it as a PDF to forward");
    expect(html).toContain("Open the report");
  });

  it("can be dismissed", () => {
    expect(html).toContain("Dismiss");
  });

  it("is a labelled region, and is left out of a printed report", () => {
    expect(html).toContain('aria-label="Semester report"');
    expect(html).toContain("print:hidden");
  });

  it("uses the school's colour for its accent", () => {
    expect(html).toContain("var(--org-primary)");
  });

  it("opens the report from the main button", () => {
    const onOpen = vi.fn();
    const onDismiss = vi.fn();
    const tree = view({ onOpen, onDismiss });
    findByLabel(tree, "Open the report")!.props.onClick!();
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it("dismisses from the other button without opening anything", () => {
    const onOpen = vi.fn();
    const onDismiss = vi.fn();
    const tree = view({ onOpen, onDismiss });
    findByLabel(tree, "Dismiss")!.props.onClick!();
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("uses no dashes in what it says", () => {
    expect(html.replace(/<[^>]*>/g, " ")).not.toMatch(/[–—]/);
  });
});
