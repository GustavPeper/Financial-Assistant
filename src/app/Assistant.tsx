"use client";
import { useEffect, useState } from "react";
import type { respond } from "@/lib/assistant";
import type { Draft, Saved } from "@/lib/plan";
import type { Engine } from "@/lib/ai/interpret";
import styles from "./assistant.module.css";

type Reply = Awaited<ReturnType<typeof respond>>;
const kr = (n: number) => new Intl.NumberFormat("sv-SE").format(n / 100) + " kr";
async function post(profile: string, input: object, signal?: AbortSignal) {
  const res = await fetch("/api/assistant", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({ profile, ...input }),
  });
  if (!res.ok)
    throw Error(
      res.status === 409 ? "Planen har ändrats. Ladda om sidan." : "Kunde inte nå assistenten. Försök igen.",
    );
  return res.json();
}
function Summary({ p }: { p: NonNullable<Reply["plan"]> }) {
  return (
    <details>
      <summary>Granska förutsättningar</summary>
      <p>
        Netto {kr(p.income)} · Utgifter {kr(p.expenses)} · Avbetalningar {kr(p.repayments)} · Kommande
        utgifter {kr(p.upcoming)} per månad
      </p>
      <p>
        Buffert {kr(p.reserve)} av {kr(p.target)} · Bostad {kr(p.home)} av{" "}
        {p.deposit === null ? "okänt mål" : kr(p.deposit)}
      </p>
      <p>
        {p.experience === "new" ? "Nybörjare" : "Erfaren"} ·{" "}
        {p.access === "soon" ? "Behöver pengarna snart" : "Lång spartid"} ·{" "}
        {p.risk === "accept" ? "Accepterar förluster" : "Försiktig"}
      </p>
    </details>
  );
}
export default function Assistant({
  profile,
  engines,
  connected,
}: {
  profile: string;
  engines: Engine[];
  connected: boolean;
}) {
  const [saved, setSaved] = useState<Saved | null>(null);
  const [busy, setBusy] = useState(connected);
  const [error, setError] = useState("");
  const [provider, setProvider] = useState(
    engines.includes("openai") ? "openai" : engines.includes("anthropic") ? "anthropic" : "offline",
  );
  const [retry, setRetry] = useState<{ text: string; base: Draft; history: string[] }>();
  const [message, setMessage] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [draft, setDraft] = useState<Draft>({});
  const [reply, setReply] = useState<Reply>();
  const [choice, choose] = useState<"A" | "B" | "delete">();
  useEffect(() => {
    if (!connected) return;
    const controller = new AbortController();
    post(profile, { action: "read" }, controller.signal)
      .then(setSaved)
      .catch(() => {
        if (!controller.signal.aborted) setError("Kunde inte läsa sparad plan. Kontrollera databasen.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [connected, profile]);
  async function send(text: string, base = draft, history = recent, engine = provider) {
    if (!text.trim() || busy) return;
    setBusy(true);
    setRetry(undefined);
    setError("");
    choose(undefined);
    try {
      const answer: Reply = await post(profile, {
        provider: engine,
        message: text,
        draft: base,
        recent: history,
        language: reply?.language ?? "sv",
      });
      if (answer.fallback) {
        setRetry({ text, base, history });
        setError("AI-svaret kunde inte verifieras. Ditt utkast är oförändrat.");
        return;
      }
      setRecent([...history, text, answer.text.slice(0, 1200)].slice(-6));
      setReply(answer);
      setDraft(answer.draft);
      setMessage("");
    } catch (e) {
      if (engine !== "offline") setRetry({ text, base, history });
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function confirm() {
    if (!choice || busy) return;
    setBusy(true);
    setError("");
    try {
      const current = saved ? { version: saved.version, confirmedAt: saved.confirmedAt } : {};
      setSaved(
        await post(
          profile,
          choice === "delete"
            ? { action: "delete", ...current }
            : { action: saved ? "replace" : "save", ...current, data: { ...reply?.plan, choice } },
        ),
      );
      setRetry(undefined);
      choose(undefined);
      setReply(undefined);
      setDraft({});
      setRecent([]);
      setMessage("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const plan = reply?.plan;
  return (
    <section className={styles.chat} aria-label="Sparassistent">
      <h2>Vad vill du spara till?</h2>
      <p>Berätta på svenska eller engelska. Använd bara påhittade uppgifter.</p>
      {saved && (
        <div className={styles.saved}>
          <strong>
            Sparad plan {saved.data.choice} · {saved.confirmedAt.slice(0, 10)} · version {saved.version}
          </strong>
          <p>
            {kr(saved.data.monthly)}/mån i {saved.data.months} månader. Först buffert till{" "}
            {kr(saved.data.target)}, sedan {kr(saved.data.choice === "B" ? saved.data.etf : 0)}/mån i ETF och
            resten till bostad. Har något ändrats?
          </p>
          <Summary p={saved.data} />
          <button
            disabled={busy}
            onClick={() => {
              const { choice, ...base } = saved.data;
              void send("Visa plan " + choice, { ...base, priority: choice }, []);
            }}
          >
            Utgå från sparad plan
          </button>
          <button disabled={busy} onClick={() => choose("delete")}>
            Ta bort plan
          </button>
        </div>
      )}
      <div aria-live="polite">
        {recent.length > 2 && (
          <details>
            <summary>Tidigare meddelanden</summary>
            {recent.slice(0, -2).map((s, i) => (
              <p key={i}>{s}</p>
            ))}
          </details>
        )}
        {reply && (
          <div lang={reply.language}>
            <p className={styles.user}>{recent.at(-2)}</p>
            <p>{reply.text}</p>
          </div>
        )}
        {plan && reply?.comparison && (
          <>
            <strong>
              {kr(plan.monthly)}/mån · {plan.months} månader · buffert först
            </strong>
            <Summary p={plan} />
            <div className={styles.cards}>
              {(["A", "B"] as const).map((id) => {
                const row = reply.comparison![id];
                return (
                  <div key={id}>
                    <strong>{id === "A" ? "A · Bostad först" : "B · Investera tidigare"}</strong>
                    <p>
                      Efter bufferten per månad
                      <br />
                      Bostad {kr(row.monthlyHome)} · ETF {kr(row.monthlyETF)}
                    </p>
                    <p>
                      Efter {plan.months} månader
                      <br />
                      Buffert {kr(row.reserve)}
                      <br />
                      Bostad {kr(row.home)}
                      <br />
                      Insatt i ETF {kr(row.invested)}
                    </p>
                    {!!row.reserveGap && <p>Saknas till buffert {kr(row.reserveGap)}</p>}
                    {row.shortfall !== null && <p>Saknas till bostad {kr(row.shortfall)}</p>}
                    {connected && (
                      <button disabled={busy} onClick={() => choose(id)}>
                        Välj plan {id}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            <p>
              Endast insättningar. Värdet kan falla.{" "}
              {connected ? "Du kan avstå från båda." : "För att spara planen behövs PostgreSQL."}
            </p>
          </>
        )}
        {choice && (
          <div>
            <p>
              {choice === "delete"
                ? "Ta bort den sparade planen?"
                : "Jag bekräftar att " +
                  kr(plan!.monthly) +
                  " per månad är hållbart och vill " +
                  (saved ? "ersätta min plan med " : "spara ") +
                  choice +
                  "."}
            </p>
            <button disabled={busy} onClick={confirm}>
              Bekräfta {choice === "delete" ? "borttagning" : saved ? "ersättning" : "sparande"}
            </button>
            <button disabled={busy} onClick={() => choose(undefined)}>
              Avbryt
            </button>
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        {retry && (
          <div>
            <button disabled={busy} onClick={() => send(retry.text, retry.base, retry.history)}>
              Försök igen med AI
            </button>
            <button
              disabled={busy}
              onClick={() => {
                setProvider("offline");
                void send(retry.text, retry.base, retry.history, "offline");
              }}
            >
              Fortsätt med lokala regler
            </button>
          </div>
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(message);
        }}
      >
        <input
          aria-label="Meddelande till sparassistenten"
          placeholder="Jag har börjat jobba och vill spara …"
          maxLength={800}
          value={message}
          disabled={busy}
          onChange={(e) => {
            setMessage(e.target.value);
            setRetry(undefined);
            setError("");
          }}
        />
        <button disabled={busy || !message.trim()}>{busy ? "Vänta …" : "Skicka"}</button>
      </form>
      <label>
        Svar från{" "}
        <select
          disabled={busy}
          value={provider}
          onChange={(e) => {
            setProvider(e.target.value);
            setRetry(undefined);
            setError("");
          }}
        >
          <option value="offline">Lokala regler</option>
          {engines.map((id) => (
            <option key={id} value={id}>
              {id}
            </option>
          ))}
        </select>
      </label>
      {provider !== "offline" && (
        <p>Text, utkast, senaste meddelanden och historiskt snitt skickas till {provider}.</p>
      )}
    </section>
  );
}
