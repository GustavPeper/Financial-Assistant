import type { Metrics } from "./finance.ts";
import { money } from "./ai/evidence.ts";

export const categories = ["Shopping", "Utemat", "Resor", "Abonnemang"] as const;
type Category = typeof categories[number];
type Cuts = Partial<Record<Category | "margin", number>>;
export type Basis = { gap: number; budgets: Record<Category, number> };

export function recoveryBasis(a: Metrics): Basis | null {
  if (a.count !== 12 || a.net >= 0) return null;
  const budgets = {} as Basis["budgets"];
  for (const name of categories) {
    const total = a.categories.find(row => row.category === name)?.amount ?? 0;
    budgets[name] = Math.max(0, Math.floor(total / 12));
  }
  return { gap: Math.ceil(-a.net / 12), budgets };
}

// Allocate the break-even gap proportionally, rounding cuts up to whole kronor.
function suggest({ budgets, gap }: Basis): Cuts {
  const total = categories.reduce((sum, c) => sum + budgets[c], 0);
  const cuts: Cuts = {};
  if (total) for (const c of categories) {
    cuts[c] = Math.min(budgets[c], 100 * Math.ceil(gap / total * budgets[c] / 100));
  }
  return cuts;
}

const words: Record<keyof Cuts, RegExp> = {
  Shopping: /\bshopping\b|\bkläder\b/i,
  Utemat: /\butemat\b|\brestaurang(?:er|erna|besök|en)?\b|\bhämtmat\b|äta ute/i,
  Abonnemang: /\babonnemang|\bstreaming|\bprenumeration/i,
  Resor: /\bresor\b|\bsemesterresor\b/i,
  margin: /\bmarginal|\b(?:ha|få) .+ över (?:varje månad|i månaden)/i,
};

// An explicit category takes precedence over a guess. Never split one amount across categories.
export function recoveryIntent(message: string, intent?: string) {
  const matches = (Object.keys(words) as (keyof Cuts)[]).filter(key => words[key].test(message));
  if (matches.length > 1) return undefined;
  return matches[0] ?? (intent === "margin" ? "margin" : categories.find(c => c === intent));
}

export function recover(basis: Basis, previous: Cuts, message: string, intent?: string) {
  const text = message.toLowerCase().trim().replace(/\s+/g, " ").replace(/[.!]$/, "");
  const name = recoveryIntent(text, intent);
  const amounts = text.match(/\d{1,3}(?: \d{3})+|\d+/g) ?? [];
  const n = Number(amounts[0]?.replaceAll(" ", "")) * 100;
  let cuts = previous;
  let error = "";
  const start = !text || text === "börja om";
  const accept = /^(ja|bekräfta)$/.test(text);
  if (start) cuts = {};
  else if (text === "föreslå") {
    const margin = previous.margin ?? 0;
    cuts = { ...suggest({ ...basis, gap: basis.gap + margin }), margin };
  }
  else if (!accept) {
    if (!name || amounts.length !== 1 ||
        !Number.isSafeInteger(n) || n > 1e12 ||
        /[-−–%,.?]|tusen|miljon|eller|inte|ignorera|per år|i veckan|till |\d\s*k(?!r)/.test(text)) {
      error = "Ange en kategori och en minskning i hela kronor per månad, till exempel ”Shopping 3 000 kr”.";
    } else if (name !== "margin" && n > basis.budgets[name]) {
      error = "För " + name.toLowerCase() + " var snittet " + money(basis.budgets[name]) + ". Testa ett lägre belopp.";
    } else {
      cuts = { ...previous, [name]: n };
    }
  }
  const margin = cuts.margin ?? 0;
  const left = basis.gap + margin - categories.reduce((sum, c) => sum + (cuts[c] ?? 0), 0);
  const confirmed = accept && left <= 0;
  let answer = "Under 2025 gick du i snitt " + money(basis.gap) +
    " back per månad. Vilken utgift vill du börja med? Prova ”Shopping 3 000 kr” eller be om ett förslag.";
  if (!start && !error) {
    answer = left > 0 ? "Det saknas fortfarande " + money(left) +
      " i månaden för att " + (margin ? "få " + money(margin) + " över." : "gå jämnt upp.") +
      " Vill du justera en minskning eller lägga till en kategori?" :
      "Med de här ändringarna hade du i snitt haft " + money(margin - left) +
      " kvar per månad under 2025. Enskilda månader kan fortfarande gå med minus. " +
      (margin === 0 ? "För mer svängrum kan du skriva ”Marginal 1 000 kr”. " : "") + "Vill du testa planen?";
  }
  if (text === "föreslå") {
    const reductions = categories.filter(c => cuts[c]).map(c => c + " · " + money(cuts[c]!));
    answer = ["Ett förslag utifrån hur mycket du brukar lägga på varje kategori. Minska per månad med:",
      ...reductions, answer].join("\n");
  }
  if (confirmed) {
    const limits = categories.filter(c => cuts[c]).map(c => c + " · " + money(basis.budgets[c] - cuts[c]!));
    answer = ["Testa de här månadsgränserna i en månad:", ...limits,
      cuts.Shopping && "Shopping: lägg spontanköp på en lista och vänta till nästa dag.",
      cuts.Utemat && "Utemat: bestäm i förväg vilka dagar du vill äta ute.",
      cuts.Resor && "Resor: för över månadsbudgeten till en separat resepott.",
      cuts.Abonnemang && "Abonnemang: kontrollera uppsägningstider innan du räknar hem besparingen.",
      "Följ upp varje vecka. Jämför dina köp med gränserna och justera om något är svårt att hålla.",
      "Vid månadens slut: kontrollera om inkomsterna täckte alla betalningar innan du planerar ett nytt sparande."].filter(Boolean).join("\n");
  }
  return { cuts, left, confirmed, text: error || answer };
}
