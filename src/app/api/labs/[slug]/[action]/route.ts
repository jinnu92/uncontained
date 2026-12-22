import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getModule } from "@/lib/content";
import { engine } from "@/lib/lab";
import { slugSchema } from "@/lib/schema";
import { SOLVED_COOKIE } from "@/lib/lab/flag";

export const dynamic = "force-dynamic";

const uuid = z.string().uuid();
const bodies = {
  launch: z.object({}).strict(),
  exec: z.object({ sessionId: uuid, command: z.string().max(512) }),
  verify: z.object({ sessionId: uuid.nullable().optional(), flag: z.string().max(256).nullable().optional() }),
  stop: z.object({ sessionId: uuid }),
};
type Action = keyof typeof bodies;

const err = (status: number, error: string) => NextResponse.json({ error }, { status });

/** Reject cross-site requests: a page on another origin must not drive the learner's lab. */
function sameOrigin(req: NextRequest) {
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return false;
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ slug: string; action: string }> }) {
  if (!sameOrigin(req)) return err(403, "Cross-origin request refused");
  const { slug, action } = await ctx.params;
  if (!slugSchema.safeParse(slug).success || !(action in bodies)) return err(404, "Not found");
  if (!req.headers.get("content-type")?.includes("application/json")) return err(415, "Send JSON");

  const raw = await req.text();
  if (raw.length > 4096) return err(413, "Request too large");
  let json: unknown;
  try {
    json = raw ? JSON.parse(raw) : {};
  } catch {
    return err(400, "Invalid JSON");
  }
  const parsed = bodies[action as Action].safeParse(json);
  if (!parsed.success) return err(400, "Invalid request");

  const mod = await getModule(slug);
  if (!mod) return err(404, "Unknown module");

  try {
    switch (action as Action) {
      case "launch":
        if (mod.lab.type !== "mock-terminal") return err(400, "This module uses your own practice cluster");
        return NextResponse.json(await engine.launch(mod));
      case "exec": {
        const b = parsed.data as z.infer<typeof bodies.exec>;
        return NextResponse.json(await engine.exec(mod, b.sessionId, b.command));
      }
      case "verify": {
        const b = parsed.data as z.infer<typeof bodies.verify>;
        const result = await engine.verify(mod, b.sessionId ?? null, b.flag ?? null);
        const res = NextResponse.json(result);
        // A module with an answer key (debrief) only sends it to a browser that has shown the flag.
        // The flag is kept in an httpOnly cookie scoped to this module's page; the page re-checks its hash.
        if (result.ok && mod.debrief && mod.lab.verify === "flag" && b.flag) {
          res.cookies.set(SOLVED_COOKIE, Buffer.from(b.flag.trim(), "utf8").toString("base64url"), {
            httpOnly: true,
            sameSite: "strict",
            path: `/modules/${slug}`,
            maxAge: 60 * 60 * 24 * 365,
          });
        }
        return res;
      }
      case "stop": {
        const b = parsed.data as z.infer<typeof bodies.stop>;
        await engine.stop(b.sessionId);
        return NextResponse.json({ ok: true });
      }
    }
  } catch (e) {
    return err(500, (e as Error).message);
  }
}
