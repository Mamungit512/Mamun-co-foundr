import type { OrgBranding } from "@/features/school/registry/types";

// What the semester report shows for the school: the logo on the button and
// header, the text alternative for it, and how the school reads in a sentence.
// Always the school's own marks, never the platform's.
export function reportBranding(branding: OrgBranding, schoolName: string) {
  return {
    logoUrl: branding.reportLogoUrl ?? branding.logoUrl,
    logoAlt: branding.wordmark ?? schoolName,
    orgName: branding.shortName ?? branding.wordmark ?? schoolName,
  };
}
