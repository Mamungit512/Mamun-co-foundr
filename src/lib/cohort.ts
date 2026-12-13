import { seasonForMonth, seasonLabel } from "./semesters";

export function getCurrentCohortLabel(date: Date = new Date()): string {
  const month = date.getMonth() + 1; // 1-12
  const year = date.getFullYear();

  return `${seasonLabel(seasonForMonth(month))} ${year} Cohort`;
}
