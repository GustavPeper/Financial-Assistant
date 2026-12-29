import { chatRequest, chatTurn, coachProposal } from "@/lib/ai/coach";
import { assistantProvider } from "@/lib/ai/assistant-provider";
import { available } from "@/lib/ai/interpret";
import { boundedTransport, meteredChat } from "@/lib/ai/chat-budget";
import { database } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin) ||
      new URL(origin).host !== req.headers.get("host")) return new Response(null, {status:403});
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, {status:415});
  const input = chatRequest.safeParse(await req.json().catch(() => null));
  if (!input.success) return new Response(null, {status:400});
  try {
    const env = process.env;
    const generate = available(env).includes("openai") && env.DATABASE_URL
      ? meteredChat(database(), env.OPENAI_MODEL!, Number(env.ASSISTANT_CHAT_MONTHLY_USD),
          assistantProvider("openai", env, boundedTransport, coachProposal))
      : undefined;
    const signal = AbortSignal.any([req.signal, AbortSignal.timeout(25000)]);
    const answer = await chatTurn(input.data, generate, signal);
    return Response.json(answer, { headers: { "Cache-Control":"no-store" } });
  } catch {
    return new Response(null, {status:503});
  }
}
