import type { TermDates } from "@/lib/semesters";

export type OrgBranding = {
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  logoUrl: string;
  /**
   * Logo for the semester report's button and header. A square or round mark
   * reads best. Default: logoUrl.
   */
  reportLogoUrl?: string;
  faviconUrl?: string;
  wordmark?: string;
  /** How the school reads inside a sentence ("UT"). Default: wordmark. */
  shortName?: string;
};

export type OrgLanding = {
  headline: string;
  subheadline: string;
  heroImageUrl?: string;
  ctaPrimaryLabel: string;
  ctaSecondaryLabel: string;
};

export type OrgLimits = {
  unlimitedSwipes: boolean;
  unlimitedMessages: boolean;
};

export type OnboardingStepId =
  | "photo"
  | "about"
  | "startup"
  | "background"
  | "priorities"
  | "review";

export type OrgOnboarding = {
  totalSteps: number;
  apiEndpoint: string;
  steps: OnboardingStepId[];
  step2RequiredFields: (keyof OnboardingData)[];
};

export type OrgPrivacyPolicyMeta = {
  downloadUrl?: string;
  /**
   * Version string of the privacy policy currently in force for this org
   * (e.g. its effective date). Bump it to force every user to re-accept.
   * Consumed by the edge-safe consent helper + middleware gate.
   */
  version?: string;
};

/**
 * Search and share metadata for the org's public landing page, the only
 * indexable page on its subdomain. Never "UT Austin" / "at Austin" /
 * "Texas McCombs" (MCFM-153).
 */
export type OrgSeo = {
  /** Under 60 characters. Default: "Find Your Co-Founder | {school} Co-Foundr Matching". */
  title?: string;
  /** Under 155 characters. Default: landing.subheadline. */
  description?: string;
  /**
   * 1200×630 share image under /public. Replace the file to change the image;
   * no code change needed. Default: branding.logoUrl.
   */
  ogImageUrl?: string;
};

export type OrgSemesterReport = {
  /** What is coming next, shown under "What's next", e.g. ["Workspace Collaboration", "faculty check-ins"]. */
  roadmap: string[];
  /** The school's published term dates. Terms not listed use the calendar rule. */
  terms?: TermDates[];
};

export type OrgConfig = {
  branding: OrgBranding;
  landing: OrgLanding;
  seo?: OrgSeo;
  semesterReport?: OrgSemesterReport;
  limits: OrgLimits;
  onboarding: OrgOnboarding;
  privacyPolicy?: OrgPrivacyPolicyMeta;
  termsAndConditions?: OrgPrivacyPolicyMeta;
  /** Per-org Resend template ID overrides. Keys are EmailType values. Unlisted keys fall back to the default catalog entry. */
  emailTemplates?: Partial<Record<string, string>>;
  /** Display name on meetup emails: "{emailFromName} <meetups@mamuncofoundr.com>". Default: "{wordmark} Co-Foundr". */
  emailFromName?: string;
};
