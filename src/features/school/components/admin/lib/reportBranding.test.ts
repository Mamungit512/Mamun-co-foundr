import { describe, expect, it } from "vitest";
import type { OrgBranding } from "@/features/school/registry/types";
import { ORG_REGISTRY } from "@/features/school/registry/registry";
import { reportBranding } from "./reportBranding";

const base: OrgBranding = {
  primaryColor: "#000000",
  accentColor: "#000000",
  backgroundColor: "#ffffff",
  textColor: "#000000",
  logoUrl: "/orgs/x/logo.svg",
};

describe("reportBranding", () => {
  it("uses the report logo when the school has one", () => {
    expect(
      reportBranding({ ...base, reportLogoUrl: "/orgs/x/mark.svg" }, "X U")
        .logoUrl,
    ).toBe("/orgs/x/mark.svg");
  });

  it("falls back to the school's main logo", () => {
    expect(reportBranding(base, "X U").logoUrl).toBe("/orgs/x/logo.svg");
  });

  it("names the school by short name, then wordmark, then school name", () => {
    expect(
      reportBranding({ ...base, shortName: "XU", wordmark: "X University" }, "X U")
        .orgName,
    ).toBe("XU");
    expect(
      reportBranding({ ...base, wordmark: "X University" }, "X U").orgName,
    ).toBe("X University");
    expect(reportBranding(base, "X U").orgName).toBe("X U");
  });

  it("gives UT its own logo and reads as UT, never the platform's logo", () => {
    const ut = reportBranding(ORG_REGISTRY.ut.branding, "University of Texas");
    expect(ut.orgName).toBe("UT");
    expect(ut.logoUrl).toContain("/orgs/ut/");
    expect(ut.logoUrl.toLowerCase()).not.toContain("mamun");
  });
});
