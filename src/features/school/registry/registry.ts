import type { OrgConfig } from "./types";

export const DEFAULT_ORG_CONFIG: OrgConfig = {
  branding: {
    primaryColor: "#000000",
    accentColor: "#333333",
    backgroundColor: "#0d0d0d",
    textColor: "#ffffff",
    logoUrl: "/img/mamun-transparent-logo.png",
  },
  landing: {
    headline: "Find your co-founder.",
    subheadline: "Connect with the right people to build something great.",
    ctaPrimaryLabel: "Get started",
    ctaSecondaryLabel: "Sign in",
  },
  limits: {
    unlimitedSwipes: true,
    unlimitedMessages: true,
  },
  onboarding: {
    totalSteps: 4,
    apiEndpoint: "/api/profile",
    steps: ["photo", "about", "background", "review"],
    step2RequiredFields: [
      "firstName",
      "lastName",
      "title",
      "country",
      "city",
      "experience",
      "personalIntro",
      "isTechnical",
    ],
  },
};

export const ORG_REGISTRY: Record<string, OrgConfig> = {
  ut: {
    branding: {
      primaryColor: "#BF5700",
      accentColor: "#333F48",
      backgroundColor: "#FFFFFF",
      textColor: "#333F48",
      logoUrl: "/orgs/ut/logo.svg",
      reportLogoUrl: "/orgs/ut/shield.png",
      faviconUrl: "/orgs/ut/favicon.ico",
      wordmark: "University of Texas",
      shortName: "UT",
    },
    semesterReport: {
      roadmap: ["Workspace Collaboration", "faculty check-ins"],
      // UT Austin registrar academic calendars (registrar.utexas.edu/calendars).
      // Fall 2030 is not published yet.
      terms: [
        { id: "fall-2026", firstDay: "2026-08-24", lastDay: "2026-12-14" },
        { id: "spring-2027", firstDay: "2027-01-11", lastDay: "2027-05-03" },
        { id: "summer-2027", firstDay: "2027-06-03", lastDay: "2027-08-16" },
        { id: "fall-2027", firstDay: "2027-08-23", lastDay: "2027-12-13" },
        { id: "spring-2028", firstDay: "2028-01-18", lastDay: "2028-05-08" },
        { id: "summer-2028", firstDay: "2028-06-07", lastDay: "2028-08-21" },
        { id: "fall-2028", firstDay: "2028-08-28", lastDay: "2028-12-18" },
        { id: "spring-2029", firstDay: "2029-01-08", lastDay: "2029-04-30" },
        { id: "summer-2029", firstDay: "2029-06-06", lastDay: "2029-08-20" },
        { id: "fall-2029", firstDay: "2029-08-27", lastDay: "2029-12-17" },
        { id: "spring-2030", firstDay: "2030-01-14", lastDay: "2030-05-06" },
        { id: "summer-2030", firstDay: "2030-06-05", lastDay: "2030-08-19" },
      ],
    },
    landing: {
      headline: "Find your co-founder at the University of Texas.",
      subheadline:
        "An exclusive co-founder matching community for Longhorns building the next great company.",
      heroImageUrl: "/orgs/ut/hero.jpg",
      ctaPrimaryLabel: "Join with your UT email",
      ctaSecondaryLabel: "Sign in",
    },
    // Final copy from Tes (MCFM SEO ticket); do not edit without Tes.
    seo: {
      title: "Find Your Co-Founder | University of Texas Co-Foundr",
      description:
        "Verified University of Texas students, matched by values and skills. Meet your future co-founder and start building.",
      ogImageUrl: "/orgs/ut/og.png",
    },
    limits: {
      unlimitedSwipes: true,
      unlimitedMessages: true,
    },
    onboarding: {
      totalSteps: 6,
      apiEndpoint: "/api/profile",
      steps: ["photo", "about", "startup", "background", "priorities", "review"],
      step2RequiredFields: [
        "firstName",
        "lastName",
        "title",
        "country",
        "city",
        "experience",
        "personalIntro",
        "isTechnical",
        "utStatus",
        "utCollege",
        "utDegreeType",
      ],
    },
    privacyPolicy: {
      downloadUrl: "/orgs/ut/privacy-policy.pdf",
      version: "2026-06-01",
    },
    termsAndConditions: {
      downloadUrl: "/orgs/ut/terms-and-conditions.pdf",
      version: "2026-06-15",
    },
    emailTemplates: {
      welcome: "ut-welcome-email-01",
      profileReminder: "profile-completion-03-1",
      weeklyProfileViews: "ut-weekly-profile-02",
      reEngagement: "ut-re-engagment-03",
      messageNotification: "ut-notifications-design-05",
      mutualMatch: "ut-mutual-match-06",
      meetupProposed: "ut-propose-a-meetup-09",
      meetupAccepted: "ut-meetup-accepted-10",
      meetupDeclined: "ut-meetup-declined-11",
      utAnnouncement: "ut-new-feature-update-05",
    },
    emailFromName: "UT Austin Co-Foundr",
  },
};

export function getOrgConfig(slug: string): OrgConfig | null {
  return ORG_REGISTRY[slug] ?? null;
}

export const STEP3_COMPLETIONS: Record<string, (data: OnboardingData) => boolean> = {
  ut: (data) =>
    data.hasStartup !== undefined &&
    data.intent !== undefined &&
    (data.hasStartup === "no" ||
      (data.hasStartup === "yes" &&
        data.coFounderStatus !== undefined &&
        data.equityExpectation !== undefined)),
};
