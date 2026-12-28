"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Result } from "@/lib/ai/service";
import type { ReactNode } from "react";

const subscribe = () => () => {};

const labels = { mock: "Simulerad analys", live: "AI-genererad analys", fallback: "Analysen misslyckades · visar beräknade fakta", insufficient: "För lite historik" };
export default function Analysis({ profileId, children }: { profileId: string; children?: ReactNode }) {
  const [result, setResult] = useState<Result>();
  const [state, setState] = useState<"ready" | "loading" | "error">("ready");
  const pending = useRef<AbortController | null>(null);
  // Wait for hydration so mounting effects cannot cancel a replayed click.
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  useEffect(() => () => pending.current?.abort(), []);
  async function request() {
    const controller = new AbortController();
    pending.current = controller;
    setState("loading");
    try {
      const res = await fetch("/api/analysis", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId }), signal: controller.signal
      });
      if (!res.ok) throw Error();
      const data = await res.json();
      if (!controller.signal.aborted) { setResult(data); setState("ready") }
    } catch { if (!controller.signal.aborted) setState("error") }
  }
  const busy = state === "loading";
  return <section className="analysis" aria-label="Din analys">
    <div className="action">
      <div><h2>Din ekonomi i korthet</h2><p role="status">{busy ? "Går igenom inkomster och utgifter …" : result ? labels[result.mode] : "Se vad som påverkar din vardagsekonomi."}</p></div>
      <button type="button" disabled={!hydrated || busy} onClick={request}>{busy ? "Analyserar …" : state === "error" || result?.mode === "fallback" ? "Försök igen" : result ? "Analysera igen" : "Analysera min ekonomi"}</button>
    </div>
    {state === "error" && <p role="alert">Det gick inte att hämta analysen. Kontrollera anslutningen och försök igen.</p>}
    {result && <div aria-busy={busy} className="report">
      <p className="intro">{result.overview}</p><p>{result.summary}</p>
      {result.cards.map(c => <article key={c.id}><h3>{c.title}</h3><p>{c.text}</p>
        <details><summary>Så har vi räknat</summary><p>{c.basis} · <strong>{c.value}</strong></p></details></article>)}
      <aside><h3>Nästa steg</h3><p>{result.step}</p></aside><p>{result.limit}</p>
    </div>}
    {children}
  </section>
}
