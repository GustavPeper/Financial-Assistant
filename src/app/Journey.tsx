"use client";

import { useRef, useState } from "react";
import { amount, purpose, readPrompt, type Suggestion } from "@/lib/journey";
import Coach from "./Coach";
import styles from "./journey.module.css";

const format = new Intl.NumberFormat("sv-SE");
const kr = (ore: number) => format.format(ore / 100) + "\u00a0kr";
const example = "Jag vill spara 500 kr i månaden i ett år till en resa.";
type Step = "welcome" | "prompt" | "chat" | "review" | "path";

function Arrow({ back = false }: { back?: boolean }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"
    style={{ transform: back ? "rotate(180deg)" : undefined }}>
    <path d="M4 12h16m-7-7 7 7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}

export default function Journey() {
  const [step, setStep] = useState<Step>("welcome");
  const [message, setMessage] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const [suggestion, setSuggestion] = useState<Suggestion>({});
  const [payment, setPayment] = useState<string | null>(null);
  const [period, setPeriod] = useState("");
  const [month, setMonth] = useState(1);
  const heading = useRef<HTMLHeadingElement>(null);
  const prompt = useRef<HTMLTextAreaElement>(null);

  function go(next: Step) {
    setStep(next);
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      heading.current?.focus({ preventScroll: true });
    });
  }

  function localPlan() {
    const data = readPrompt(message);
    setSuggestion(data);
    setPeriod(String(data.months ?? 12));
    setPayment(data.monthly ? String(data.monthly / 100).replace(".", ",") : null);
    go("review");
  }

  const months = /^\d+$/.test(period) && Number(period) <= 600 ? Number(period) : 0;
  const target = suggestion.target;
  const goal = purpose(message);
  const calculatePayment = !!target && payment === null && !!months;
  const monthly = calculatePayment ? Math.ceil(target / months) : amount(payment ?? "") ?? 0;
  const total = calculatePayment ? target : monthly * months;
  const balance = (index: number) => calculatePayment ? Math.ceil(total * index / months) : index * monthly;
  const last = month === months;
  const welcome = step === "welcome";
  const back = step === "path" ? "review" : step === "review" ? "prompt" : "welcome";

  function reset() {
    setMessage("");
    go("prompt");
  }

  if (step === "chat") return <Coach initial={message} reset={reset} localPlan={localPlan}/>;

  return <main className={styles.space} data-step={step}>
    {!welcome && <button className={styles.back} onClick={() => go(back)}>
      <Arrow back/>{step === "path" ? "Ändra planen" : "Tillbaka"}
    </button>}
    <div className={styles.content} key={step}>
      {welcome && <>
        <h1 tabIndex={-1} ref={heading}>Välkommen till Gurr, <span>din ekonomiska assistent!</span></h1>
        <button className={styles.primary} onClick={() => go("prompt")}>Kom igång <Arrow/></button>
      </>}
      {step === "prompt" && <>
        <h1 tabIndex={-1} ref={heading}>Vad vill du spara till?</h1>
        <p>Berätta så mycket eller lite du vill. Det går bra att vara osäker.</p>
        <form onSubmit={e => { e.preventDefault(); if (message.trim()) dialog.current?.showModal(); }}>
          <textarea aria-label="Berätta om ditt sparande" ref={prompt} value={message} maxLength={4000}
            placeholder="Jag har lite pengar över varje månad …"
            onChange={e => setMessage(e.target.value)}/>
          <div className={styles.actions}>
            {!message && <button type="button" className={styles.quiet} onClick={() => {
              setMessage(example);
              prompt.current?.focus();
            }}>Prova ett exempel</button>}
            <button disabled={!message.trim()} className={styles.primary}>
              Fortsätt <Arrow/>
            </button>
          </div>
        </form>
        <small>Demo · Använd bara påhittade uppgifter.</small>
        <dialog ref={dialog} className={styles.consent} aria-labelledby="consent-title" aria-describedby="consent-info">
          <h2 id="consent-title">Får Gurr analysera din ekonomi?</h2>
          <p>Med hjälp av tidigare inkomster och utgifter kan Gurr anpassa sparplanen efter din ekonomi.</p>
          <small id="consent-info">Vi använder den fiktiva profilen User 1. Vid AI-samtal skickas dina meddelanden och sammanställda uppgifter till OpenAI. Anrop kan kosta pengar.</small>
          <button className={styles.primary} onClick={() => { dialog.current?.close(); go("chat"); }}>Ja, analysera min ekonomi</button>
          <button className={styles.quiet} onClick={() => { dialog.current?.close(); localPlan(); }}>Nej tack</button>
        </dialog>
      </>}
      {step === "review" && <>
        <h1 tabIndex={-1} ref={heading}>{goal ? "Spara till " + goal : "Din sparplan"}</h1>
        <p>{!suggestion.monthly && !target ? "Vilket belopp känns rimligt? Börja gärna smått." :
          target ? "Ditt mål är " + kr(target) + ". Du kan ändra belopp och tid." :
          "Känns det här lagom? Du kan ändra belopp och tid."}</p>
        <div className={styles.fields}>
          <label>Kronor per månad
            <input inputMode="decimal" placeholder="T.ex. 200" maxLength={14}
              value={calculatePayment ? String(monthly / 100).replace(".", ",") : payment ?? ""}
              onChange={e => setPayment(e.target.value)} />
          </label>
          <label>Antal månader
            <input inputMode="numeric" maxLength={3} value={period} onChange={e => setPeriod(e.target.value)}/>
          </label>
        </div>
        <div aria-live="polite">
          {!months ? <p>Välj mellan 1 och 600 månader.</p> :
            !monthly ? <p>{payment ? "Ange ett positivt belopp i kronor och ören." : "Fyll i beloppet för att se summan."}</p> :
            <p>Efter {months === 1 ? "en månad" : months + " månader"} har du lagt undan <em>{kr(total)}</em>.</p>}
          {!!target && !!total && total < target && <small>Det saknas {kr(target - total)} till målet.</small>}
          {calculatePayment && monthly * months !== total && <small>Beloppet varierar med ett öre för att nå målet exakt.</small>}
        </div>
        <button disabled={!total} className={styles.primary} onClick={() => {setMonth(1); go("path");}}>
          Godkänn planen <Arrow/>
        </button>
        <small>Utan ränta. Inga pengar flyttas.</small>
      </>}
      {step === "path" && <>
        <p>Månad {month} av {months}</p>
        <h1 tabIndex={-1} ref={heading} aria-live="polite">{kr(balance(month))} sparat</h1>
        <p>{month === 1 ? "Börja med att lägga undan " : "Lägg undan "}
          {kr(balance(month) - balance(month - 1))}
          {month === 1 ? " när räkningarna är betalda." :
           last ? " så är planen klar." :
           month * 2 === months ? " så är du halvvägs genom planen." :
           goal ? " till " + goal + " den här månaden." : " den här månaden."}</p>
        {months > 1 && <div className={styles.track}>
          <div className={styles.dots} aria-hidden="true">
            {Array.from({ length: Math.min(months, 13) }, (_, index) =>
              <i key={index} data-active={index / Math.min(months - 1, 12) <= (month - 1) / (months - 1)} />)}
          </div>
          <input type="range" min="1" max={months} value={month} aria-label="Visa månad"
            aria-valuetext={"Månad " + month + " av " + months + ", " + kr(balance(month))}
            style={{backgroundSize: (month - 1) / (months - 1) * 100 + "% 4px"}}
            onChange={e => setMonth(Number(e.target.value))}/>
          <div><span>Månad 1</span><span>{kr(total)} efter {months} månader</span></div>
        </div>}
        <div className={styles.controls}>
          {month > 1 && <button className={styles.previous} aria-label="Föregående månad"
            onClick={() => setMonth(month-1)}><Arrow back/></button>}
          {last ? <button className={styles.primary} onClick={reset}>Gör en ny plan <Arrow/></button> :
            <button className={styles.primary} onClick={() => setMonth(month+1)}>Nästa månad <Arrow/></button>}
        </div>
        <small>Räkneexempel · Inga pengar flyttas.</small>
      </>}
    </div>
  </main>;
}
