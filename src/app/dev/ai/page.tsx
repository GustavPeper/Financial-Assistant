import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { traces } from "@/lib/ai/inspect";
export const dynamic = "force-dynamic";
export default async function Inspector() {
  if (process.env.NODE_ENV !== "development" || ! /^(localhost|127\.0\.0\.1)(:\d+)?$/.test((await headers()).get("host") ?? "")) notFound();
  const records = traces();
  return <main><h1>Analyslogg</h1><p>De senaste lokala körningarna. Uppdatera sidan efter en analys.</p>
    {records.length === 0 && <p>Inga körningar ännu.</p>}
    {records.map(({ profile, at, trace }) => <details key={at}><summary>{profile} · {at} · {trace.provider} · {trace.ms} ms</summary>
      <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{JSON.stringify({ ...trace, input: { ...trace.input, context: JSON.parse(trace.input.context) } }, null, 2)}</pre></details>)}</main>
}
