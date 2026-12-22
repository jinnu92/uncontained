import { randomUUID } from "node:crypto";
import type { ExecResult, LabEngine, LaunchResult, VerifyResult } from "./engine";
import { flagMatches } from "./flag";

type Session = { slug: string; fixed: boolean; hintsShown: number; expires: number };
const TTL_MS = 2 * 60 * 60 * 1000;
const MAX_SESSIONS = 500;
const sessions = new Map<string, Session>();

function sweep() {
  const now = Date.now();
  for (const [id, s] of sessions) if (s.expires < now) sessions.delete(id);
}

const norm = (s: string) => s.trim().replace(/\s+/g, " ");
const SHELL_WORDS = new Set(["for", "if", "while", "do", "then"]);
/** The programs a lab knows about (first word of each accepted command), never the full commands. */
const toolsOf = (cmds: { cmd: string[] }[]) =>
  [...new Set(cmds.flatMap((c) => c.cmd.map((k) => norm(k).split(" ")[0].replace(/^\(/, ""))))]
    .filter((t) => t && !SHELL_WORDS.has(t))
    .sort();

/** Mock engine: answers commands from the module's lab/mock.json. No containers are started. */
export const mockEngine: LabEngine = {
  async launch(mod): Promise<LaunchResult> {
    if (!mod.mock) throw new Error("This module has no mock terminal");
    sweep();
    if (sessions.size >= MAX_SESSIONS) sessions.delete(sessions.keys().next().value!);
    const sessionId = randomUUID();
    sessions.set(sessionId, { slug: mod.slug, fixed: false, hintsShown: 0, expires: Date.now() + TTL_MS });
    return { sessionId, prompt: mod.mock.prompt, boot: mod.mock.boot, mode: "mock" };
  },

  async exec(mod, sessionId, command): Promise<ExecResult> {
    const s = sessions.get(sessionId);
    if (!s || s.slug !== mod.slug || !mod.mock) return { output: "Lab session expired. Press Launch Lab again." };
    s.expires = Date.now() + TTL_MS;
    const c = norm(command);
    if (c === "") return { output: "" };
    if (c === "clear") return { output: "", clear: true };
    const tools = toolsOf(mod.mock.commands);
    if (c === "help") {
      return {
        output:
          `Tools available in this lab:\n  ${tools.join("  ")}\n\n` +
          "There is no walkthrough here: explore like an attacker would.\n" +
          "Type `hint` for a nudge. Each hint gives away a little more; the last one is the exact command.",
      };
    }
    if (c === "hint") {
      const all = mod.mock.hints;
      const i = Math.min(s.hintsShown, all.length - 1);
      s.hintsShown = i + 1;
      const more = i < all.length - 1 ? "\n(type `hint` again for more)" : "";
      return { output: `Hint ${i + 1} of ${all.length}: ${all[i]}${more}` };
    }
    const hit = mod.mock.commands.find((x) => x.cmd.some((k) => norm(k) === c));
    if (!hit) {
      const bin = c.split(" ")[0];
      return tools.includes(bin)
        ? { output: `${bin}: no result for that exact command in this practice lab. Check the path and options, or type \`hint\`.` }
        : { output: `${bin}: not available in this practice lab. Type \`help\` to see the tools it has.` };
    }
    const output = s.fixed && hit.outFixed !== undefined ? hit.outFixed : hit.out;
    if (hit.fix) s.fixed = true;
    return { output };
  },

  async verify(mod, sessionId, flag): Promise<VerifyResult> {
    const lab = mod.lab;
    if (lab.verify === "flag") {
      if (!flag) return { ok: false, message: "Enter the flag you found." };
      return flagMatches(flag, lab.flagSha256!)
        ? { ok: true, message: "Flag accepted." }
        : { ok: false, message: "Not the flag. Check for typos and copy the whole value." };
    }
    if (lab.verify === "fix") {
      const s = sessionId ? sessions.get(sessionId) : undefined;
      if (!s || s.slug !== mod.slug) return { ok: false, message: "Launch the lab and apply the fix first." };
      return s.fixed
        ? { ok: true, message: mod.mock?.fixMessage ?? "Fix verified." }
        : { ok: false, message: "The container still has the weakness. Apply the fix, then verify again." };
    }
    return { ok: false, message: "This module has no lab check." };
  },

  async stop(sessionId) {
    sessions.delete(sessionId);
  },
};
