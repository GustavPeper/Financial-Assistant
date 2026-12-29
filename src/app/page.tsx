import Link from "next/link";
import { source } from "@/lib/source";
import { profiles } from "@/lib/demo";
import { analyse } from "@/lib/finance";
import Analysis from "./Analysis";
import Planner from "./Planner";
import {opening,profileContext} from "@/lib/profile-context";
import Assistant from "./Assistant";
import { recoveryBasis } from "@/lib/recovery";
import { available } from "@/lib/ai/interpret";
import Journey from "./Journey";

export const dynamic = "force-dynamic";
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ profil?: string }> }) {
  if ((await searchParams).profil) return {};
  return { title: "Gurr · Din sparplan", description: "Skapa en enkel sparplan och följ den månad för månad." };
}
const currency = new Intl.NumberFormat("sv-SE", { maximumFractionDigits: 2 });
const money = (ore: number) => currency.format(ore / 100) + " kr";
const labels = ["Jan", "Feb", "Mar", "Apr", "Maj", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dec"];

export default async function Home({ searchParams }: {
  searchParams: Promise<{ profil?: string }>;
}) {
  const { profil } = await searchParams;
  if (!profil) return <Journey />;
  const selected = profiles.find(p => p.id === profil) ?? profiles[0];
  const connected = Boolean(process.env.DATABASE_URL);
  const data = await source(selected);
  const metrics = analyse(data?.transactions ?? []);
  const months = metrics.months.filter(m => m.month.startsWith("2025"));
  const last = months.at(-1);
  if (!data || !last) {
    return <main><h1>Demodata saknas</h1><p>Läs in demoprofilerna för att visa översikten.</p></main>;
  }
  const max = Math.max(1, ...months.map(m => m.remaining));
  const min = Math.min(0, ...months.map(m => m.remaining));
  const scale = (value: number) => (value / (max - min)) * 100 + "%";
  const monthLabel = (month: string) => labels[Number(month.slice(5)) - 1];
  return <main>
    <header>
      <strong><svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <path fill="currentColor" d="M1 16h14v14A14 14 0 0 1 1 16Zm16-1V1h14a14 14 0 0 1-14 14Zm0 15V16h14a14 14 0 0 1-14 14Z" />
      </svg>Gurr</strong>
      <span className="badge">Fiktiva uppgifter · {connected ? "PostgreSQL" : "Förhandsvisning"}</span>
    </header>
    <nav aria-label="Välj demoprofil">
      {profiles.map(p => <Link key={p.id} href={`/?profil=${p.id}`}
        aria-current={p.id === selected.id ? "page" : undefined}>{p.name}</Link>)}
    </nav>
    <h1>{data.name} i {data.city}</h1>
    <p>{monthLabel(last.month)} {last.month.slice(0, 4)} · {data.focus}</p>
    <Assistant introduction={opening(profileContext(selected,metrics))} key={"assistant-" + selected.id} profile={selected.id} connected={connected} engines={available(process.env)} />
    <section aria-label="Månadsöversikt">
      <div className="summary">
        <div>Kvar efter betalningar<b>{money(last.remaining)}</b></div>
        <div>Inkomster<b>{money(last.income)}</b></div>
        <div>Utgifter<b>{money(last.expenses)}</b></div>
      </div>
      <div className="balance">
        <span>Sparkonto · {money(data.savingsOre + metrics.savingsChange)}</span>
        {last.financing !== 0 && <span>{last.financing > 0 ? "Lån" : "Amortering"} · {money(last.financing)}</span>}
      </div>
    </section>
    <Analysis key={selected.id} profileId={selected.id}>
      <Planner basis={recoveryBasis(metrics)} engines={available(process.env)} history={{ months: months.map(({ month, income, remaining, borrowed }) =>
        ({ month, income, remaining, borrowed })) }} />
    </Analysis>
    <section className="history">
      <h2>Kvar varje månad</h2>
      <p>Staplar under linjen visar månader då mer pengar gick ut än in.</p>
      <div className="chart" role="list">
        {months.map(m => <div key={m.month} role="listitem" className="column">
          <div className="plot" title={money(m.remaining)}>
            <i style={{ bottom: scale(-min) }} />
            <span className={m.remaining < 0 ? "negative" : ""} style={{
              bottom: scale(Math.min(0, m.remaining) - min),
              height: scale(Math.abs(m.remaining)),
            }} />
          </div>
          {monthLabel(m.month)}<span className="sr"> {money(m.remaining)}</span>
        </div>)}
      </div>
      <details><summary>Visa alla belopp</summary>
        <div className="table"><table><thead><tr><th>Månad</th><th>Inkomst</th><th>Utgifter</th><th>Lån netto</th><th>Kvar</th></tr></thead>
          <tbody>{months.map(m => <tr key={m.month}>
            <td>{m.month}</td><td>{money(m.income)}</td><td>{money(m.expenses)}</td><td>{money(m.financing)}</td><td>{money(m.remaining)}</td>
          </tr>)}</tbody>
        </table></div>
      </details>
    </section>
    <footer>Demoläge · Inga bankkonton är anslutna. Här visas inga finansiella råd.</footer>
  </main>;
}
