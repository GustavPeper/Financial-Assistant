import type { Metrics } from "../finance.ts";
export const money = (ore: number) => new Intl.NumberFormat("sv-SE", { maximumFractionDigits: 2 }).format(ore / 100) + " kr";
export type Fact = {
  id: string;
  title: string;
  value: string;
  basis: string;
  text: string;
  step: string;
};
const categories = ["Livsmedel", "Boende", "Utemat", "Resor", "Transport", "Abonnemang", "Shopping", "El", "Försäkring", "Barnomsorg", "Oförutsett"];

export function facts(a: Metrics) {
  const list: Fact[] = [];
  function add(id: string, title: string, value: string, basis: string, text: string, step: string) {
    list.push({ id, title, value, basis, text, step });
  }
  if (a.count < 3)
    return list;
  if (a.net < 0)
    add("deficit", "Pengarna minskade", money(a.net), "Alla externa betalningar 2025, in minus ut", "Utbetalningarna var större än det som kom in. Börja med det du lättast kan påverka.", "Titta på den största valfria utgiften under en minusmånad och välj en mindre förändring där.");
  if (a.financing > 0)
    add("loan", "Lån påverkar det som blir kvar", money(a.financing), "Låneutbetalningar minus amorteringar", "En del av det som kommer in är lånade pengar. Ett plus på kontot kan därför ge en missvisande bild av sparandet.", "Gör en separat plan för månader utan låneutbetalningar.");
  if (a.income === 0)
    add("zero", "Inga registrerade inkomster", money(0), "Summa lön, arvoden och bidrag", "Det går inte att avgöra hur utgifterna finansierades.", "Kontrollera att alla konton med inkomster finns med.");
  else if (a.incomeRange && a.incomeRange > (a.meanIncome ?? 0) / 2)
    add("irregular", "Inkomsterna varierar", money(a.incomeRange), "Skillnad mellan högsta och lägsta månadsinkomst, utan lån", "En månad med hög inkomst kan behöva räcka till en lugnare månad också.", "Utgå från en månad med låg inkomst när du planerar vilka räkningar du behöver täcka.");
  if (a.financing < 0)
    add("principal", "Amortering minskar skulden", money(-a.financing), "Amorteringar minus nya lån", "Amorteringen minskar utrymmet på kontot men betalar också av på skulden.", "Skilj amortering från ränta när du går igenom vad boendet kostar.");
  const variable = a.categories.filter(c => ["Utemat", "Shopping", "Resor"].includes(c.category)).reduce((s, c) => s + c.amount, 0);
  if (variable > a.expenses * .35)
    add("flex", "Utemat, shopping och resor", money(variable), "Årets sammanlagda köp i kategorierna efter returer", "En stor del av utgifterna ligger här. Det ger utrymme att välja vad som är viktigast för dig.", "Välj mellan utemat, shopping och resor och prova en egen månadsgräns för den kategorin.");
  const growing = a.categories.filter(c => categories.includes(c.category) && c.category !== "Oförutsett" && (c.delta ?? 0) > 500000).sort((a, b) => Number(b.delta) - Number(a.delta))[0];
  if (growing)
    add("growth", "Mer till " + growing.category.toLowerCase(), money(growing.delta!), "Ökning under 2025 jämfört med 2024 efter returer", "Utgifterna för " + growing.category.toLowerCase() + " har stigit. Underlaget visar inte om priser eller vanor ligger bakom.", "Jämför dina köp inom " + growing.category.toLowerCase() + " under samma månad båda åren.");
  if (a.deficits)
    add("dips", "Månader med minus", a.deficits + " av " + a.count, "Månader då utbetalningar översteg inbetalningar", "Ett genomsnitt kan dölja perioder då pengarna inte räckte till.", "Öppna månadsöversikten och undersök vad som hände under den svagaste månaden.");
  if (!a.deficits && a.net > 0)
    add("consistent", "Pengarna räckte hela perioden", money(a.net), "Samlat kassaflöde 2025, utan interna överföringar", "Du har undvikit minus under de redovisade månaderna. Det ger en bra grund för att planera större utgifter.", "Skilj pengar för kommande årsutgifter från det du vill behålla som buffert.");
  if (a.incomeRange === 0 && a.income > 0)
    add("stable", "Jämna inkomster", money(a.medianIncome!), "Samma inkomst varje redovisad månad", "Inkomsten har varit förutsägbar, vilket underlättar planeringen.", "Gå igenom vilka betalningar som kommer mellan löneutbetalningarna.");
  if (a.seasonal.length)
    add("season", "Dyrare tider på året", a.seasonal.map(m => new Intl.DateTimeFormat("sv-SE", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2025, +m - 1, 1)))).join(", "), "Över årsmedianen med mer än 10 % varje år 2023–2025", "Samma månader återkommer med högre utgifter.", "Planera för de återkommande topparna redan under billigare månader.");
  if (a.unusual.length)
    add("spike", "Ovanligt stora utgifter", a.unusual.map(m => m.month).join(", "), "Tydligt över den typiska månadsutgiften", "Kostsamma månader kan dra upp snittet.", "Kontrollera vilka av köpen som var engångsutgifter.");
  if (a.recurring.length)
    add("recurring", "Återkommande betalningar", money(a.recurring.reduce((s, r) => s + r.amount, 0)), "Fasta betalningar till samma mottagare under minst sex månader", "Regelbundna betalningar tar plats i budgeten redan innan månaden börjar.", "Se över återkommande betalningar och kontrollera vilka avtal du fortfarande använder.");
  if (a.count < 12)
    add("gaps", "Ofullständigt år", a.count + " av 12 månader", "Registrerade månader under 2025", "Det saknas underlag för en helårsbild.", "Kontrollera vilka månader som saknas.");
  return list;
}
