import { z } from "zod";
import { assistantProvider } from "@/lib/ai/assistant-provider";
import { engines } from "@/lib/ai/interpret";
import { boundedTransport, meteredChat } from "@/lib/ai/chat-budget";
import { extract, quotes } from "@/lib/ai/journey";
import { database } from "@/lib/db";

export const runtime = "nodejs";
const schema = z.strictObject({ message: z.string().trim().min(1).max(4000), provider: z.enum(engines) });

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin) ||
      new URL(origin).host !== req.headers.get("host")) return new Response(null, {status:403});
  if (!req.headers.get("content-type")?.startsWith("application/json")) return new Response(null, {status:415});
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response(null, {status:400});
  const { message, provider } = parsed.data;
  try {
    const local = provider === "ollama";
    const model = assistantProvider(provider, process.env, local ? fetch : boundedTransport, quotes);
    const generate = local ? model : meteredChat(database(),
      process.env[provider.toUpperCase()+"_MODEL"] ?? "", Number(process.env.ASSISTANT_CHAT_MONTHLY_USD), model);
    const signal = AbortSignal.any([req.signal, AbortSignal.timeout(local ? 60000 : 25000)]);
    return Response.json(await extract(message, generate, signal), { headers: { "Cache-Control":"no-store" } });
  } catch {
    return new Response(null, {status:503});
  }
}
