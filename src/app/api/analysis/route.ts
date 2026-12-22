import { profiles } from "@/lib/demo";
import { source } from "@/lib/source";
import { analyse } from "@/lib/finance";
import { configuration, run } from "@/lib/ai/service";
import { record } from "@/lib/ai/inspect";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin && new URL(request.url).protocol + "//" + request.headers.get("host") !== origin)
    return new Response(null, { status: 403 });
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 415 });
  const body = await request.json().catch(() => null);
  const profile = profiles.find(p => p.id === body?.profileId);
  if (!profile)
    return new Response(null, { status: 400 });
  try {
    const data = await source(profile);
    if (!data)
      return new Response(null, { status: 404 });
    const { result, trace } = await run(analyse(data.transactions), { ...configuration(), signal: request.signal });
    record(profile.id, trace);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  }
  catch {
    return new Response(null, { status: 503 });
  }
}
