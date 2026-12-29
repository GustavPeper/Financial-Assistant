"use client";

import { useEffect, useRef, useState } from "react";
import { amount, purpose } from "@/lib/journey";
import { comparison, kr, provision, schedule, type Reply, type Savings, type Turn } from "@/lib/saving";
import styles from "./journey.module.css";

type Props = { initial: string; reset: () => void; localPlan: () => void };
type Step = "chat" | "review" | "path";

export default function Coach({initial, reset, localPlan}: Props) {
  const [step, setStep] = useState<Step>("chat");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [reply, setReply] = useState<Reply>();
  const [approved, setApproved] = useState<Savings>();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(initial);
  const [error, setError] = useState("");
  const [month, setMonth] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const goal = purpose(initial.replace(/buffert|emergency|reserv/gi, "")) ?? "målet";

  useEffect(() => {
    heading.current?.focus({preventScroll:true});
    window.scrollTo(0, 0);
  }, [step]);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [turns, step, pending]);

  useEffect(() => {
    if (!pending) return;
    const controller = new AbortController();
    async function send() {
      try {
        const response = await fetch("/api/journey/chat", {
          method: "POST",
          headers: {"Content-Type":"application/json"},
          body: JSON.stringify({
            consent: true, message: pending, draft: reply?.draft ?? {}, recent: turns.slice(-6),
          }),
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]),
        });
        if (!response.ok) throw Error(String(response.status));
        const answer: Reply = await response.json();
        if (controller.signal.aborted) return;
        setTurns([...turns, {role:"user", text:pending}, {role:"assistant", text:answer.text}]);
        setReply(answer);
      } catch (e) {
        if (controller.signal.aborted) return;
        setError(e instanceof Error && e.message === "400"
          ? "Kontrollera meddelandet. Använd bara påhittade uppgifter och ta bort känslig information."
          : "Gurr kunde inte svara just nu. Försök igen eller fortsätt med den lokala planen.");
        setMessage(pending);
      } finally {
        if (!controller.signal.aborted) setPending("");
      }
    }
    // Cancel an interrupted mount before it can dispatch a paid request.
    const timer = window.setTimeout(send, 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [pending, turns, reply]);

  function showPlan(plan: Savings) {
    setApproved(plan);
    setReply(current => current && {...current, draft:plan, plan, preview:false});
    setMonth(0);
    setStep("path");
  }

  return <main className={styles.space} data-step={step}>
    <button className={styles.back} onClick={reset}>Börja om</button>
    <div className={styles.content} key={step}>
      {step === "chat" && <>
        <h1 tabIndex={-1} ref={heading}>Din ekonomi</h1>
        <small>Fiktiv profil · User 1 · 2025</small>
        <div className={styles.log} role="log" aria-label="Samtal med Gurr" ref={log} tabIndex={0}>
          {turns.map((t, i) => <p key={i} data-role={t.role}>
            <span className="sr">{t.role === "user" ? "Du" : "Gurr"}. </span>{t.text}
          </p>)}
          {pending && <p data-role="user">{pending}</p>}
        </div>
        {pending && <p role="status">Gurr tänker …</p>}
        {error && <p role="alert">{error}</p>}
        {reply?.offline && <small>Guidad demo · OpenAI är inte anslutet. Svara med belopp eller nej. Fria frågor kräver OpenAI.</small>}
        {reply?.plan && !pending && <button className={styles.primary} onClick={() => setStep("review")}>
          {reply.preview ? "Granska alternativet" : "Visa min sparplan"}
        </button>}
        {approved && !pending && <button className={styles.quiet} onClick={() => showPlan(approved)}>Till godkänd plan</button>}
        <form onSubmit={e => {
          e.preventDefault();
          if (!message.trim() || pending) return;
          setError("");
          setPending(message.trim());
          setMessage("");
        }}>
          <textarea aria-label="Skriv till Gurr" rows={2} maxLength={4000} disabled={!!pending}
            value={message} placeholder={reply?.offline ? "Svara med ett belopp …" : "Skriv till Gurr …"}
            onChange={e => setMessage(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}/>
          <div className={styles.actions}>
            <button disabled={!!pending || !message.trim()} className={styles.primary}>{error ? "Försök igen" : "Skicka"}</button>
          </div>
        </form>
        {(error || reply?.offline) && <button className={styles.quiet} onClick={localPlan}>Fortsätt utan analys</button>}
      </>}
      {step === "review" && reply?.plan && <>
        <h1 tabIndex={-1} ref={heading}>Din sparplan</h1>
        <Review plan={reply.plan} rows={reply.rows} approve={showPlan}
          discuss={plan => {
            if (plan) setReply({...reply, draft:plan, plan});
            setStep("chat");
          }}/>
      </>}
      {step === "path" && approved && <>
        <Monthly plan={approved} goal={goal} month={month} change={setMonth} heading={heading} rows2025={reply!.rows}/>
        <div className={styles.controls}>
          <button className={styles.quiet} onClick={() => {
            if (reply) setReply({...reply, plan:approved, draft:approved, preview:false});
            setStep("review");
          }}>Ändra planen</button>
          <button className={styles.quiet} onClick={() => setStep("chat")}>Fråga Gurr om planen</button>
        </div>
      </>}
    </div>
  </main>;
}

const inputAmount = (ore: number) => String(ore / 100).replace(".", ",");

function Review({plan, rows, approve, discuss}: {
  plan: Savings; rows: Reply["rows"]; approve: (p: Savings) => void; discuss: (p?: Savings) => void;
}) {
  const [total, setTotal] = useState(inputAmount(plan.monthly));
  const [split, setSplit] = useState(inputAmount(plan.bufferMonthly));
  const [period, setPeriod] = useState(String(plan.months));
  const monthly = amount(total);
  const bufferMonthly = /^0([,.]0{1,2})?$/.test(split.trim()) ? 0 : amount(split);
  const months = /^\d{1,3}$/.test(period) ? Number(period) : 0;
  const valid = monthly && bufferMonthly !== undefined && bufferMonthly <= monthly && months && months <= 600
    ? {...plan, monthly, bufferMonthly, months} : undefined;
  const projection = valid ? schedule(valid) : [];
  const end = projection.at(-1);
  const shortfall = Math.max(0, (plan.target ?? 0) - (end?.saved ?? 0));
  return <>
    <p>Välj hur mycket du vill spara och hur stor del som går till bufferten.</p>
    <div className={styles.fields}>
      <label>Totalt per månad (kr)
        <input inputMode="decimal" maxLength={14} value={total} onChange={e => setTotal(e.target.value)}/>
      </label>
      <label>Till bufferten per månad (kr)
        <input inputMode="decimal" maxLength={14} value={split} disabled={plan.bufferGoal <= plan.reserve}
          onChange={e => setSplit(e.target.value)}/>
      </label>
      <label>Antal månader
        <input inputMode="numeric" maxLength={3} value={period} onChange={e => setPeriod(e.target.value)}/>
      </label>
    </div>
    <div aria-live="polite">
      {!valid || !end ? <p>{!monthly ? "Ange ett positivt månadssparande." :
        !months || months > 600 ? "Välj mellan 1 och 600 månader." :
        "Välj ett belopp till bufferten mellan 0 kr och " + kr(monthly) + "."}</p> : <>
        <p>På {projection.length === 1 ? "en månad" : projection.length + " månader"} sparar du <em>{kr(end.total)}</em>.</p>
        {projection.length < months && !shortfall && end.reserve >= plan.bufferGoal &&
          <small>Du når målen före den valda sluttiden. Planen slutar då.</small>}
        <p>Till bufferten går {kr(end.reserve - plan.reserve)} och till målet {kr(end.saved)}.</p>
        {shortfall > 0 && <p>Det saknas {kr(shortfall)} till målet. Testa en längre tid eller ett högre belopp.</p>}
        {end.reserve < plan.bufferGoal && <p>Det saknas {kr(plan.bufferGoal - end.reserve)} till bufferten.</p>}
        {plan.upcoming > 0 && <small>Utöver sparandet behövs {kr(provision(plan))} per månad för kommande utgifter
          {plan.due ? " i " + plan.due + " mån." : "."}</small>}
        <small>{comparison(rows, valid)}</small>
      </>}
    </div>
    <button disabled={!valid || !end} className={styles.primary} onClick={() => valid && approve(valid)}>Godkänn planen</button>
    <button className={styles.quiet} onClick={() => discuss(valid)}>Fråga Gurr om planen</button>
    <small>Räkneexempel utan ränta. Inga pengar flyttas.</small>
  </>;
}

function Monthly({ plan, goal, month, change, heading, rows2025 }: {
  plan: Savings; goal: string; month: number; change: (n:number) => void;
  rows2025: Reply["rows"];
  heading: React.RefObject<HTMLHeadingElement | null>;
}) {
  const rows = schedule(plan);
  const row = rows[month];
  const label = "Månad " + (month + 1) + " av " + rows.length;
  return <>
    <p>{label}</p>
    <h1 ref={heading} tabIndex={-1} aria-live="polite">{kr(row.goal + row.buffer)}</h1>
    <p>Att spara denna månad</p>
    <dl className={styles.split}>
      <dt>Buffert</dt><dd>{kr(row.buffer)}</dd>
      <dt>Till {goal}</dt><dd>{kr(row.goal)}</dd>
    </dl>
    <h2>Så ligger du till</h2>
    <dl className={styles.split}>
      <dt>Buffert</dt><dd>{kr(row.reserve)}{plan.bufferGoal > 0 && " av " + kr(plan.bufferGoal)}</dd>
      <dt>Sparmål</dt><dd>{kr(row.saved)}{plan.target && " av " + kr(plan.target)}</dd>
      <dt>Totalt nysparat</dt><dd>{kr(row.total)}</dd>
    </dl>
    {rows.length > 1 && <div className={styles.track}>
      <input type="range" min={1} max={rows.length} value={month+1} aria-label="Visa månad"
        aria-valuetext={label} onChange={e => change(Number(e.target.value)-1)}
        style={{backgroundSize: month / (rows.length-1) * 100 + "% 4px"}}/>
      <div><span>Månad 1</span><span>Månad {rows.length}</span></div>
    </div>}
    <div className={styles.controls}>
      {month > 0 && <button className={styles.previous} aria-label="Föregående månad" onClick={() => change(month-1)}>←</button>}
      {month < rows.length - 1 && <button className={styles.primary} onClick={() => change(month+1)}>Nästa månad →</button>}
    </div>
    <details className={styles.allMonths}>
      <summary>Visa alla månader</summary>
      <small>{comparison(rows2025, plan)}</small>
      <table><thead><tr><th>Månad</th><th>Buffert</th><th>Sparmål</th><th>Totalt nysparat</th></tr></thead>
        <tbody>{rows.map((r,i) => <tr key={i}><th scope="row">{i+1}</th><td>{kr(r.buffer)}</td>
          <td>{kr(r.goal)}</td><td>{kr(r.total)}</td></tr>)}</tbody>
      </table>
    </details>
  </>;
}
