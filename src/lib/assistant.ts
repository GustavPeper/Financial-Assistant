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
const questions: Record<Field, [string, string]> = {
  income: [
    "What do you expect to take home each month after tax, excluding loans?",
    "Vad räknar du med att få efter skatt varje månad, utan lån?",
  ],
  expenses: [
    "What will regular expenses be, excluding repayments?",
    "Vad blir dina vanliga utgifter utan avbetalningar?",
  ],
  repayments: ["How much goes to repayments each month?", "Hur mycket betalar du av varje månad?"],
  upcoming: [
    "How much per month should we set aside for large upcoming expenses?",
    "Vad behöver du lägga undan per månad för större utgifter framöver?",
  ],
  reserve: ["How much do you already have in emergency savings?", "Hur mycket har du redan i buffert?"],
  home: ["How much is saved separately for a home?", "Hur mycket har du sparat separat till bostaden?"],
  target: [
    "What emergency reserve would you feel comfortable with in total?",
    "Hur stor buffert vill du ha totalt?",
  ],
  monthly: [
    "How much could you comfortably save each month?",
    "Hur mycket känns hållbart att spara per månad?",
  ],
  months: ["Roughly when would you like to buy a home?", "Ungefär när vill du köpa bostad?"],
  deposit: [
    "Do you have a cash target for the home? It's fine to say you don't know.",
    "Har du ett mål för kontantinsatsen? Det går bra att svara vet inte.",
  ],
  experience: [
    "Have you invested before or are you new to it?",
    "Har du investerat förut eller är du nybörjare?",
  ],
  access: [
    "Will you need the invested money soon or can it stay invested long term?",
    "Behöver du pengarna snart eller kan de ligga kvar länge?",
  ],
  risk: ["How do you feel about possible losses?", "Hur känner du inför risken att förlora pengar?"],
  etf: [
    "What monthly ETF contribution would you like to test? I can give an example if you're unsure.",
    "Vilket månadsbelopp vill du testa i en börshandlad fond (ETF)? Jag kan ge ett exempel om du är osäker.",
  ],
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
  const en =
    /\b(i|my|the|what|how|house|job|investing|can|yes|why|income|expenses|save|could|rent|home|money|new|don't|unsure)\b/.test(
      m,
    ) && !/[åäö]|\b(jag|min|mitt|vad|hur|vill|kan|och|hus|spara|inom)\b/.test(m)
      ? true
      : /[åäö]|\b(jag|min|mitt|vad|hur|vill|kan|och|ja|nej|hus|spara)\b/.test(m)
        ? false
        : input.language === "en";
  const t = (a: string, b: string) => (en ? a : b);
  const evidence: Record<string, number> = {};
  function money(id: string, value: number) {
    evidence[id] = z.int().parse(value);
    return new Intl.NumberFormat(en ? "en-GB" : "sv-SE").format(evidence[id] / 100) + " kr";
  }
  let p = input.draft;
  const restricted =
    /guarantee|garanter|best etf|vilken etf|which etf|ignore|ignorera|https?:|api.key|password|lösenord|other profile|annan profil|bankid|personnummer|sk-[a-z0-9]{10}/i;
  const blocked = restricted.test(m);
  const lines: string[] = [];
  if (blocked)
    lines.push(
      t(
        "I can compare contributions, but can't select products, promise returns or access other profiles.",
        "Jag kan jämföra insättningar men inte välja produkter, lova avkastning eller läsa andra profiler.",
      ),
    );
  else {
    try {
      p = interpret(input);
    } catch {
      lines.push(t("Please check the amount or time period.", "Kontrollera beloppet eller tiden."));
    }
  }
  if (p.job && !input.draft.job) {
    lines.push(t("Congratulations on the job!", "Grattis till jobbet!"));
    lines.push(t("Your old budget may have changed.", "Din tidigare budget kan ha ändrats."));
  }
  if (p.priority === "A" && input.draft.priority !== "A")
    lines.push(
      t(
        "Let's focus on the home and defer investing in plan A.",
        "Vi prioriterar bostaden och väntar med investeringar i plan A.",
      ),
    );
  if (p.priority === "B" && input.draft.priority !== "B")
    lines.push(
      t(
        "Let's explore starting ETF contributions earlier in plan B.",
        "Vi tittar på att börja med ETF tidigare i plan B.",
      ),
    );
  if (/what is an etf|vad är en etf/.test(m))
    lines.push(
      t(
        "An ETF is a fund traded on an exchange. Its holdings can fall in value.",
        "En ETF är en fond som handlas på börsen. Innehaven kan minska i värde.",
      ),
    );
  if (!input.recent.length && p.housing && p.investing)
    lines.push(
      t(
        "Let's see how regular saving and ETF investing could fit alongside a possible home purchase.",
        "Vi kan se hur månadssparande och ETF:er passar ihop med ett möjligt bostadsköp.",
      ),
    );
  if (p.months && p.months !== input.draft.months)
    lines.push(t("Working timeline", "Preliminär tid") + " · " + p.months + t(" months.", " månader."));
  if (history.average !== null && /history|historik|2025/.test(m)) {
    lines.push(
      t(
        "Average left excluding borrowing in observed months of 2025",
        "Kvar i snitt utan lån under observerade månader 2025",
      ) +
        " · " +
        money("average", history.average) +
        t(". Future income may differ.", ". Framtida inkomster kan skilja sig."),
    );
  }
  if (/why|varför/.test(m))
    lines.push(
      t(
        "The reserve comes first so an unexpected bill needn't force an investment sale.",
        "Bufferten kommer först så att en oväntad räkning inte tvingar dig att sälja.",
      ),
    );
  if (
    (p.risk === "cautious" && input.draft.risk !== p.risk) ||
    (p.access === "soon" && input.draft.access !== p.access)
  )
    lines.push(
      t(
        "An ETF is an exchange-traded fund. It can lose value when you need the money. You can defer investing.",
        "En ETF är en börshandlad fond. Den kan falla i värde när pengarna behövs. Du kan vänta med att investera.",
      ),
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
        t("Monthly room after commitments", "Kvar per månad efter åtaganden") +
          " · " +
          money("capacity", capacity) +
          ".",
      );
    if (capacity <= 0 || (p.monthly ?? 0) > capacity) {
      lines.push(
        t("The budget falls short by ", "Det saknas ") +
          money("gap", (p.monthly ?? 0) - capacity) +
          t(
            " per month. What expense or income could change?",
            " i månaden. Vilken utgift eller inkomst kan ändras?",
          ),
      );
      next = undefined;
    } else if (p.monthly && p.etf && p.etf > p.monthly) next = "etf";
    else if (!waiting.length) {
      plan = terms.strip().parse(p);
      comparison = comparePlans(plan);
      lines.push(
        t("Plan A keeps ", "Plan A ger ") +
          money("difference", comparison.difference) +
          t(
            " more for your home. Plan B starts investing after the reserve. ETF values are unknown.",
            " mer till bostaden. Plan B börjar investera efter bufferten. ETF:ens framtida värde är okänt.",
          ),
      );
      if (!comparison.difference)
        lines.push(
          t(
            "The reserve uses the entire budget in this period.",
            "Bufferten tar hela sparandet under perioden.",
          ),
        );
      if (/invest more|investera mer/.test(m))
        lines.push(
          t("You could redirect up to ", "Du kan omfördela högst ") +
            money("redirect", plan.monthly - plan.etf) +
            t(" monthly from home savings.", " per månad från bostadssparandet."),
        );
      lines.push(
        p.priority === "neither"
          ? t("Neither chosen.", "Inget valt.")
          : t(
              "Would you like to change anything or keep either plan?",
              "Vill du ändra något eller behålla någon av planerna?",
            ),
      );
    }
  }
  if (
    p.target !== undefined &&
    p.reserve !== undefined &&
    (input.draft.target !== p.target || input.draft.reserve !== p.reserve || !waiting.length)
  )
    lines.push(
      t("Reserve still needed", "Saknas till bufferten") +
        " · " +
        money("reserveGap", calculateEmergencyReserve(p)) +
        ".",
    );
  let question = "";
  if (p.pendingRent) question = t("How much extra rent per month?", "Hur mycket höjs hyran per månad?");
  else if (next === "etf" && p.example)
    question =
      t("Try an adjustable example of ", "Testa ett justerbart exempel på ") +
      money("example", p.example) +
      t(" a month?", " i månaden?");
  else if (next) {
    const index = fields.indexOf(next);
    const second = fields[index + 1];
    question = [
      next,
      ...(["income", "repayments", "reserve", "target"].includes(next) && waiting.includes(second)
        ? [second]
        : []),
    ]
      .map((k) => questions[k][en ? 0 : 1])
      .join(" ");
  }
  return {
    language: en ? ("en" as const) : ("sv" as const),
    text: [...lines, question].join(" ").trim(),
    question,
    draft: p,
    plan,
    comparison,
    evidence,
    fallback: false,
  };
}
