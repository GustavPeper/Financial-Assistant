import { modelTurn } from "./ai/model-turn.ts";
import { z } from "zod";
import {
  terms,
  draft,
  calculateMonthlyCapacity,
  calculateEmergencyReserve,
  comparePlans,
  type Draft,
} from "./plan.ts";
import { engines } from "./ai/interpret.ts";
import type { Generate } from "./ai/providers.ts";

export const request = z.strictObject({
  profile: z.string().max(40),
  provider: z.enum(["offline", ...engines]),
  language: z.enum(["sv", "en"]),
  message: z.string().trim().min(1).max(800),
  draft,
  recent: z.array(z.string().max(1200)).max(6),
});
type Input = z.infer<typeof request>;
type Field = keyof z.infer<typeof terms>;
const questions: Record<Field, string> = {
  income: "Vad räknar du med att få efter skatt varje månad, utan lån?",
  expenses: "Vad blir dina vanliga utgifter utan avbetalningar?",
  repayments: "Hur mycket betalar du av varje månad?",
  upcoming: "Vad behöver du lägga undan per månad för större utgifter framöver?",
  reserve: "Hur mycket har du redan i buffert?",
  home: "Hur mycket har du sparat separat till bostaden?",
  target: "Hur stor buffert vill du ha totalt?",
  monthly: "Hur mycket känns hållbart att spara per månad?",
  months: "Ungefär när vill du köpa bostad?",
  deposit: "Har du ett mål för kontantinsatsen? Det går bra att svara vet inte.",
  experience: "Har du investerat förut eller är du nybörjare?",
  access: "Behöver du pengarna snart eller kan de ligga kvar länge?",
  risk: "Hur känner du inför risken att förlora pengar?",
  etf: "Vilket månadsbelopp vill du testa i en börshandlad fond (ETF)? Jag kan ge ett exempel om du är osäker.",
};
const fields = Object.keys(questions) as Field[];
const missing = (p: Draft) => fields.filter((k) => p[k] === undefined);
const numeric = /\d+(?:[ ,\u00a0]\d{3})*(?:[.,]\d{1,2})?(?:\s*k)?\b/gi;
function ore(s: string) {
  return Math.round(
    Number(
      s
        .toLowerCase()
        .replace(/[\sk]|,(?=\d{3})/g, "")
        .replace(",", "."),
    ) * (/k/i.test(s) ? 100000 : 100),
  );
}
const labels: Partial<Record<Field, RegExp>> = {
  income: /income|take home|after tax|salary|lön|inkomst|efter skatt/,
  expenses: /expenses|spend|utgifter|kostnader/,
  repayments: /repay|debt|amort|avbetal/,
  upcoming: /upcoming|large expenses|större utgift/,
  reserve: /emergency|reserve|buffert/,
  home: /home|house|bostad|hus/,
  target: /reserve target|buffertmål/,
  monthly: /save|saving|spara|monthly|per månad/,
  deposit: /deposit|kontantinsats/,
  etf: /etf|invest/,
};
function interpret(input: Input) {
  const m = input.message.toLowerCase(),
    p = { ...input.draft };
  const job = /full[ -]?time|heltid|new job|nytt jobb|changed jobs|bytt jobb/.test(m);
  if (job) {
    p.job = true;
    delete p.income;
    delete p.expenses;
    delete p.monthly;
  }
  if (/save|saving|spar/.test(m)) p.saving = true;
  if (/house|home|hus|bostad/.test(m)) p.housing = true;
  if (/etf|invest|fond/.test(m)) p.investing = true;
  if (/probably|probbaly|maybe|kanske|within|inom/.test(m)) p.tentative = true;
  const period = m.match(/(\d+|three|tre|ten|tio|five|fem|two|två)\s*(years?|år|months?|månader?)/);
  if (period) {
    const words: Record<string, number> = {
      three: 3,
      tre: 3,
      ten: 10,
      tio: 10,
      five: 5,
      fem: 5,
      two: 2,
      två: 2,
    };
    const n = (words[period[1]] ?? Number(period[1])) * (/year|år/.test(period[2]) ? 12 : 1);
    p.months = /earlier|tidigare/.test(m)
      ? (p.months ?? 0) - n
      : /later|senare/.test(m)
        ? (p.months ?? 0) + n
        : n;
  }
  const first = missing(p)[0],
    unsure = /unsure|not sure|don't know|no idea|unknown|vet inte|osäker/.test(m);
  if (/no (debts?|repayments?|loans?)|inga (lån|avbetalningar)/.test(m)) p.repayments = 0;
  if (/no (upcoming|large|big)|inga (större|kommande)/.test(m)) p.upcoming = 0;
  if (unsure && (first === "deposit" || /deposit|price|insats|pris/.test(m))) p.deposit = null;
  if (
    /beginner|new to|never invested|no experience|nybörjare|aldrig investerat/.test(m) ||
    (first === "experience" && /^(no|nej|never|aldrig)\b/.test(m))
  )
    p.experience = "new";
  else if (
    /experienced|invested before|erfaren|investerat förut/.test(m) ||
    (first === "experience" && /^(yes|ja)\b/.test(m))
  )
    p.experience = "experienced";
  if (/long.term|länge|lång sikt|won't need|inte snart/.test(m)) p.access = "later";
  else if (/soon|snart/.test(m)) p.access = "soon";
  if (
    /worried|afraid|nervous|orolig|rädd|no risk|ingen risk|can't tolerate|cannot tolerate|not okay|tål inte/.test(
      m,
    )
  )
    p.risk = "cautious";
  else if (/accept|tolerate|okay with|ok med|tål/.test(m)) p.risk = "accept";
  if (/prioriti[sz]e the (house|home)|prioritera (huset|bostaden)|plan a\b/.test(m)) p.priority = "A";
  if (/plan b\b|invest earlier/.test(m)) p.priority = "B";
  if (/neither|inget av|ingen av/.test(m)) p.priority = "neither";
  if (p.example && /^(yes|ja|ok|sure)\b/.test(m)) {
    p.etf = p.example;
    delete p.example;
  }
  const amountsText = m.replace(period?.[0] ?? "", "");
  const values: string[] =
    (/(history|historik|in |under )/.test(m) ? amountsText.replace(/\b2025\b/g, "") : amountsText).match(
      numeric,
    ) ?? [];
  const increase =
    (/rent|hyra/.test(m) && /increase|up|höj|öka/.test(m)) ||
    (p.pendingRent && /^\d[\d ,.]*\s*(kr|sek)?$/.test(m));
  delete p.pendingRent;
  if (increase && !values.length && p.expenses !== undefined) p.pendingRent = true;
  if (/%|percent|procent|[-−]\s*\d|\d+\s*(or|eller)\s*\d/.test(m)) return draft.parse(p);
  if (increase && values.length === 1 && p.expenses !== undefined) {
    const delta = ore(values[0]);
    p.expenses += delta;
  } else if (
    !increase &&
    !/loan proceeds|lånebelopp|borrowed|lånat|loan income|student loan|studielån/.test(m)
  ) {
    const pair = fields.slice(fields.indexOf(first), fields.indexOf(first) + 2);
    const matches = fields.filter((k) => labels[k]?.test(m));
    if (
      values.length === 2 &&
      ["income", "repayments", "reserve", "target"].includes(first) &&
      !matches.some((k) => !pair.includes(k))
    ) {
      if (matches.length === 2 && m.search(labels[pair[1]]!) < m.search(labels[pair[0]]!)) pair.reverse();
      Object.assign(p, { [pair[0]]: ore(values[0]), [pair[1]]: ore(values[1]) });
    } else if (values.length === 1) {
      const k = matches.includes("upcoming")
        ? "upcoming"
        : matches.includes("etf")
          ? "etf"
          : matches.includes("target")
            ? "target"
            : matches.includes("deposit")
              ? "deposit"
              : (matches[0] ?? first);
      if (labels[k]) Object.assign(p, { [k]: ore(values[0]) });
    } else if (
      /^(none|no|nej|inga|inget|noll|zero)[.! ]*$/.test(m) &&
      ["repayments", "upcoming", "reserve", "home"].includes(first)
    ) {
      Object.assign(p, { [first]: 0 });
    }
  }
  if (p.etf !== undefined) delete p.example;
  if (unsure && missing(p)[0] === "etf" && p.monthly) p.example = Math.min(50000, p.monthly);
  return draft.parse(p);
}

export async function respond(
  input: Input,
  history: import("./profile-context.ts").History,
  generate?: Generate,
  signal = AbortSignal.timeout(25000),
) {
  if (generate) return modelTurn(input, history, generate, signal);
  const m = input.message.toLowerCase();
  const evidence: Record<string, number> = {};
  function money(id: string, value: number) {
    evidence[id] = z.int().parse(value);
    return new Intl.NumberFormat("sv-SE").format(evidence[id] / 100) + " kr";
  }
  let p = input.draft;
  const restricted =
    /guarantee|garanter|best etf|vilken etf|which etf|ignore|ignorera|https?:|api.key|password|lösenord|other profile|annan profil|bankid|personnummer|sk-[a-z0-9]{10}/i;
  const blocked = restricted.test(m);
  const lines: string[] = [];
  if (blocked)
    lines.push(
      "Jag kan jämföra insättningar men inte välja produkter, lova avkastning eller läsa andra profiler.",
    );
  else {
    try {
      p = interpret(input);
    } catch {
      lines.push("Kontrollera beloppet eller tiden.");
    }
  }
  if (p.job && !input.draft.job) {
    lines.push("Grattis till jobbet!");
    lines.push("Din tidigare budget kan ha ändrats.");
  }
  if (p.priority === "A" && input.draft.priority !== "A")
    lines.push(
      "Vi prioriterar bostaden och väntar med investeringar i plan A.",
    );
  if (p.priority === "B" && input.draft.priority !== "B")
    lines.push(
      "Vi tittar på att börja med ETF tidigare i plan B.",
    );
  if (/what is an etf|vad är en etf/.test(m))
    lines.push(
      "En ETF är en fond som handlas på börsen. Innehaven kan minska i värde.",
    );
  if (!input.recent.length && p.housing && p.investing)
    lines.push(
      "Vi kan se hur månadssparande och ETF:er passar ihop med ett möjligt bostadsköp.",
    );
  if (p.months && p.months !== input.draft.months)
    lines.push("Preliminär tid" + " · " + p.months + " månader.");
  if (history.average !== null && /history|historik|2025/.test(m)) {
    lines.push(
      "Kvar i snitt utan lån under observerade månader 2025" +
        " · " +
        money("average", history.average) +
        ". Framtida inkomster kan skilja sig.",
    );
  }
  if (/why|varför/.test(m))
    lines.push(
      "Bufferten kommer först så att en oväntad räkning inte tvingar dig att sälja.",
    );
  if (
    (p.risk === "cautious" && input.draft.risk !== p.risk) ||
    (p.access === "soon" && input.draft.access !== p.access)
  )
    lines.push(
      "En ETF är en börshandlad fond. Den kan falla i värde när pengarna behövs. Du kan vänta med att investera.",
    );
  const waiting = missing(p);
  let next: Field | undefined = waiting[0];
  let comparison, plan;
  if (
    p.income !== undefined &&
    p.expenses !== undefined &&
    p.repayments !== undefined &&
    p.upcoming !== undefined
  ) {
    const capacity = calculateMonthlyCapacity(p);
    if (
      input.draft.upcoming === undefined ||
      input.draft.repayments === undefined ||
      p.expenses !== input.draft.expenses ||
      p.income !== input.draft.income ||
      p.repayments !== input.draft.repayments ||
      p.upcoming !== input.draft.upcoming ||
      capacity <= 0 ||
      !waiting.length
    )
      lines.push(
        "Kvar per månad efter åtaganden" +
          " · " +
          money("capacity", capacity) +
          ".",
      );
    if (capacity <= 0 || (p.monthly ?? 0) > capacity) {
      lines.push(
        "Det saknas " +
          money("gap", (p.monthly ?? 0) - capacity) +
          " i månaden. Vilken utgift eller inkomst kan ändras?",
      );
      next = undefined;
    } else if (p.monthly && p.etf && p.etf > p.monthly) next = "etf";
    else if (!waiting.length) {
      plan = terms.strip().parse(p);
      comparison = comparePlans(plan);
      lines.push(
        "Plan A ger " +
          money("difference", comparison.difference) +
          " mer till bostaden. Plan B börjar investera efter bufferten. ETF:ens framtida värde är okänt.",
      );
      if (!comparison.difference)
        lines.push(
          "Bufferten tar hela sparandet under perioden.",
        );
      if (/invest more|investera mer/.test(m))
        lines.push(
          "Du kan omfördela högst " +
            money("redirect", plan.monthly - plan.etf) +
            " per månad från bostadssparandet.",
        );
      lines.push(
        p.priority === "neither"
          ? "Inget valt."
          : "Vill du ändra något eller behålla någon av planerna?",
      );
    }
  }
  if (
    p.target !== undefined &&
    p.reserve !== undefined &&
    (input.draft.target !== p.target || input.draft.reserve !== p.reserve || !waiting.length)
  )
    lines.push(
      "Saknas till bufferten" +
        " · " +
        money("reserveGap", calculateEmergencyReserve(p)) +
        ".",
    );
  let question = "";
  if (p.pendingRent) question = "Hur mycket höjs hyran per månad?";
  else if (next === "etf" && p.example)
    question =
      "Testa ett justerbart exempel på " +
      money("example", p.example) +
      " i månaden?";
  else if (next) {
    const index = fields.indexOf(next);
    const second = fields[index + 1];
    question = [
      next,
      ...(["income", "repayments", "reserve", "target"].includes(next) && waiting.includes(second)
        ? [second]
        : []),
    ]
      .map((k) => questions[k])
      .join(" ");
  }
  return {
    language: "sv" as const,
    text: [...lines, question].join(" ").trim(),
    question,
    draft: p,
    plan,
    comparison,
    evidence,
    fallback: false,
  };
}
