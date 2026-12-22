import { createHash, timingSafeEqual } from "node:crypto";

/** Flags are stored only as SHA-256 hex in module.json; compare in constant time. */
/** Cookie set after a correct flag on a module with a debrief (see the verify route and the module page). */
export const SOLVED_COOKIE = "csl-solved";

export function flagMatches(submitted: string, sha256Hex: string): boolean {
  const got = createHash("sha256").update(submitted.trim(), "utf8").digest();
  const want = Buffer.from(sha256Hex, "hex");
  return want.length === got.length && timingSafeEqual(got, want);
}
