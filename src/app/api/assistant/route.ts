import { z } from "zod";
import { request, respond } from "@/lib/assistant";
import { assistantProvider } from "@/lib/ai/assistant-provider";
import { available } from "@/lib/ai/interpret";
import { profiles } from "@/lib/demo";
import { source } from "@/lib/source";
import { analyse } from "@/lib/finance";
import { database } from "@/lib/db";
import { profileContext } from "@/lib/profile-context";
import { boundedTransport, meteredChat } from "@/lib/ai/chat-budget";
import { storedPlan as financialPlan } from "@/lib/plan";

export const runtime = "nodejs";
const control = z.strictObject({ profile: z.string(), action: z.literal("read") });
const existing = { version: z.int().positive(), confirmedAt: z.iso.datetime() };
const payload = z.union([
  request,
  control,
  control.extend({ action: z.literal("save"), data: financialPlan }),
  control.extend({ action: z.literal("replace"), data: financialPlan, ...existing }),
  control.extend({ action: z.literal("delete"), ...existing }),
]);
const fail = (status: number) => new Response(null, { status });
const json = (value: unknown) => Response.json(value, { headers: { "Cache-Control": "no-store" } });
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (
    !origin ||
    !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin) ||
    new URL(origin).host !== req.headers.get("host")
  )
    return fail(403);
  if (!req.headers.get("content-type")?.startsWith("application/json")) return fail(415);
  const parsed = payload.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400);
  const input = parsed.data;
  const profile = profiles.find((p) => p.id === input.profile);
  if (!profile) return fail(400);
  const profileId = profile.id;
  try {
    if ("action" in input) {
      if (!process.env.DATABASE_URL) return fail(503);
      const plans = database().financialPlan;
      if (input.action === "save") {
        const saved = await plans.createMany({
          data: [{ profileId, data: input.data }],
          skipDuplicates: true,
        });
        if (!saved.count) return fail(409);
      } else if (input.action !== "read") {
        const where = { profileId, version: input.version, confirmedAt: new Date(input.confirmedAt) };
        const changed =
          input.action === "delete"
            ? await plans.deleteMany({ where })
            : await plans.updateMany({
                where,
                data: { version: { increment: 1 }, confirmedAt: new Date(), data: input.data },
              });
        if (!changed.count) return fail(409);
      }
      const row = await plans.findUnique({ where: { profileId } });
      return json(row ? { ...row, data: financialPlan.parse(row.data) } : null);
    }
    if (input.provider !== "offline" && !available(process.env).includes(input.provider)) return fail(403);
    const data = await source(profile);
    if (!data) return fail(404);
    const history = profileContext(profile, analyse(data.transactions));
    const hosted = input.provider === "openai" || input.provider === "anthropic";
    if (hosted && !process.env.DATABASE_URL) return fail(503);
    const generate =
      input.provider === "offline"
        ? undefined
        : hosted
          ? meteredChat(
              database(),
              process.env[input.provider.toUpperCase() + "_MODEL"] ?? "",
              Number(process.env.ASSISTANT_CHAT_MONTHLY_USD),
              assistantProvider(input.provider, process.env, boundedTransport),
            )
          : assistantProvider(input.provider, process.env);
    const timeout = input.provider === "ollama" ? 60000 : 25000;
    const answer = await respond(
      input,
      history,
      generate,
      AbortSignal.any([req.signal, AbortSignal.timeout(timeout)]),
    );
    if ("trace" in answer && answer.trace) {
      const { trace, ...reply } = answer;
      if (process.env.NODE_ENV === "development") console.info("assistant", input.provider, trace);
      return json({
        ...reply,
        failure: trace.errors.at(-1) && reply.fallback ? trace.errors.at(-1) : undefined,
      });
    }
    return json(answer);
  } catch {
    return fail(503);
  }
}
