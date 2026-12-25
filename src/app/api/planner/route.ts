import { converse, requestSchema, available } from "@/lib/ai/interpret";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin) ||
      new URL(origin).host !== request.headers.get("host")) {
    return new Response(null, { status: 403 });
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) return new Response(null, { status: 415 });
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const { provider, ...input } = parsed.data;
  if (!available(process.env).includes(provider)) return new Response(null, { status: 403 });
  try {
    const answer = await converse(provider, input, process.env, fetch, request.signal);
    return Response.json(input.context ? answer : { intent: answer.intent }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return new Response(null, { status: 503 });
  }
}
