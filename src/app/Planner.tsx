"use client";

import { useEffect, useRef, useState } from "react";
import type { Engine, Outline } from "@/lib/ai/interpret";
import { contextFor } from "@/lib/budget";
import { money } from "@/lib/ai/evidence";
import { followUp, guidedAnswer, turn } from "@/lib/dialogue";
import type { History } from "@/lib/planning";
import { recover, recoveryIntent, categories, type Basis } from "@/lib/recovery";

type Props = { history: History; engines: Engine[]; basis: Basis | null };
const names = { ollama: "Ollama · lokal", openai: "OpenAI · betald", anthropic: "Anthropic · betald" };

export default function Planner(props: Props) {
  const [repair, setRepair] = useState(!!props.basis);
  return <details className="planner">
    <summary>{props.basis ? "Få ekonomin i balans" : "Planera mitt sparande"}</summary>
    {props.basis && <button className="quiet" onClick={() => setRepair(!repair)}>
      {repair ? "Byt till sparmål" : "Byt till utgiftsplan"} · börjar om
    </button>}
    <Conversation key={String(repair)} {...props} basis={repair ? props.basis : null} />
  </details>;
}

function Conversation({ history, engines, basis }: Props) {
  const [reply, setReply] = useState(() => turn(history, {}, ""));
  const [budget, setBudget] = useState(() => basis ? recover(basis, {}, "") : null);
  const [messages, setMessages] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [provider, setProvider] = useState<Engine | "guided">("guided");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const exchange = useRef<HTMLDivElement>(null);
  const pending = useRef<AbortController | null>(null);
  const current = budget ?? reply;

  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    const area = exchange.current;
    if (area) {
      area.scrollTop = area.scrollHeight;
      if ("previewMonths" in current && area.lastElementChild) {
        area.scrollTop -= Math.max(0, area.lastElementChild.clientHeight - area.clientHeight);
      }
    }
  }, [current]);

  async function send(text: string) {
    if (!text.trim() || busy) return;
    const reset = text.toLowerCase().trim() === "börja om";
    let intent: string | undefined;
    let outline: Outline | undefined;
    setNotice("");
    const preview = !basis && (/^visa budget$/i.test(text.trim()) ||
      (reply.memory && /^buffert\s/i.test(text.trim())));
    if (provider !== "guided" && !preview && !guidedAnswer(text, !!basis)) {
      const controller = new AbortController();
      pending.current = controller;
      setBusy(true);
      try {
        const response = await fetch("/api/planner", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ provider, message: text, stage: basis ? "recovery" : reply.stage,
            context: basis ? undefined : contextFor(reply.goal, reply.memory) }),
          signal: controller.signal,
        });
        if (!response.ok) throw Error();
        const answer: Outline = await response.json();
        intent = answer.intent;
        if (intent === "discuss") outline = answer;
        const fallback = basis ? recoveryIntent(text) : followUp(text, reply.memory);
        if ((!intent || intent === "uncertain") && !fallback) {
          const example = basis ? "Utemat 2 000 kr" :
            reply.stage === "months" ? "om två år" :
            reply.stage === "allocated" ? "5 000 kr" :
            reply.stage === "result" ? "Visa budget" :
            reply.stage === "confirm" ? "Ändra till 3 år" :
            "60 000 kr om 2 år";
          setNotice(`Jag är osäker på vad du menar. Inget har ändrats. Prova att skriva ”${example}”.`);
          return;
        }
        setNotice(intent && intent !== "uncertain" ? "Tolkat med " + names[provider] : "Visar ett guidat exempel.");
      } catch {
        if (controller.signal.aborted && controller.signal.reason !== "guided") return;
        setNotice(controller.signal.aborted ? "Visar ett guidat exempel." : "Kunde inte nå eller tolka modellen. Använder guidat läge.");
        setProvider("guided");
      } finally {
        if (pending.current === controller) {
          pending.current = null;
          setBusy(false);
        }
      }
    }
    setMessages(reset ? [] : [...messages, current.text, text].slice(-20));
    if (basis && budget) setBudget(recover(basis, budget.cuts, text, intent));
    else setReply(turn(history, reply.goal, text, intent, reply.memory, outline));
    setInput("");
    field.current?.focus();
  }

  return <>
    <p className="hint">Samtalet rensas när du byter profil eller laddar om sidan. Använd bara påhittade uppgifter.</p>
    <label className="engine">Tolka svar med
      <select value={provider} disabled={busy} onChange={event => {
        setProvider(event.target.value as Engine | "guided"); setNotice("");
      }}>
        <option value="guided">Guidad demo</option>
        {engines.map(p => <option key={p} value={p}>{names[p]}</option>)}
      </select>
    </label>
    {provider !== "guided" && <p className="hint">{provider === "ollama" ?
      "Ollama tolkar dina frågor lokalt. Sparrum räknar på din plan." : "Ditt svar och en kort sammanfattning av planen skickas till den valda tjänsten och kan kosta pengar."}</p>}
    {basis && budget && <details>
      <summary>Utgifter och minskningar per månad</summary>
      <table><thead><tr><th>Kategori</th><th>Snitt 2025</th><th>Minska med</th></tr></thead>
        <tbody>{categories.map(c => <tr key={c}><td>{c}</td><td>{money(basis.budgets[c])}</td><td>{money(budget.cuts[c] ?? 0)}</td></tr>)}</tbody>
      </table>
      <p className="hint">Önskad marginal: {money(budget.cuts.margin ?? 0)} per månad. Nya belopp ersätter tidigare minskningar. Skriv t.ex. ”Shopping 0” för att ta bort en minskning.</p>
    </details>}
    <div ref={exchange} className="exchange" role="log" aria-label="Samtal om ekonomi">
      {messages.map((text, i) => <p key={i} className={i % 2 ? "answer" : ""}>{text}</p>)}
      <p key={"reply-" + messages.length}>{current.text}</p>
    </div>
    <p role="status" className="hint">{busy ? "Tolkar ditt svar …" : notice}</p>
    {busy && <button type="button" onClick={() => pending.current?.abort("guided")}>Fortsätt i guidat läge</button>}
    {budget && !busy && (budget.left > 0 ?
      <button onClick={() => send("Föreslå")}>{Object.keys(budget.cuts).length ? "Föreslå ny fördelning" : "Föreslå fördelning"}</button> :
      !budget.confirmed && <button onClick={() => send("Ja")}>Ja, visa planen</button>)}
    {!budget && !busy && reply.stage === "allocated" && <button onClick={() => send("0")}>Börjar från noll</button>}
    {!budget && !busy && reply.stage === "confirm" && <button onClick={() => send("Ja")}>Ja, räkna ut</button>}
    {!budget && !busy && reply.stage === "result" && !reply.previewMonths &&
      <button onClick={() => send("Visa budget")}>Visa budget</button>}
    {!budget && !busy && !messages.length &&
      <button onClick={() => send("Visa budget")}>Hur mycket brukar bli över?</button>}
    <form onSubmit={event => { event.preventDefault(); send(input); }}>
      <input ref={field} aria-label="Ditt svar" readOnly={busy} autoComplete="off" maxLength={800} value={input}
        onChange={event => setInput(event.target.value)}
        placeholder={budget ? "T.ex. Utemat 2 000 kr" : reply.stage === "target" ? "T.ex. 60 000 kr om 2 år" : "Ditt svar"} />
      <button disabled={busy || !input.trim()}>Skicka</button>
    </form>
    {messages.length > 0 && <button className="quiet" disabled={busy} onClick={() => send("Börja om")}>Börja om</button>}
  </>;
}
