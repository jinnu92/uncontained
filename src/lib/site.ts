/** Where learners report problems. Change this if you fork the course. */
export const REPO_URL = "https://github.com/jinnu92/container-security-lab";

/** Pre-filled "lesson problem" issue for one module. Only the module's slug and title go into the URL. */
export function reportIssueUrl(slug: string, title: string): string {
  const q = new URLSearchParams({ template: "lesson-problem.yml", title: `[${slug}] `, module: `${slug} (${title})` });
  return `${REPO_URL}/issues/new?${q}`;
}
