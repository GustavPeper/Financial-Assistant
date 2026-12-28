import type { Profile } from "../src/lib/demo.ts";
import type { Draft } from "../src/lib/plan.ts";
import { journey } from "./assistant.ts";

// Each row is a short dialogue, a relevant evidence key and a fact to retain.
// Seven development cases and three reserved cases in each profile.
type Case = [string[], string, Partial<Draft>];
type SetOfCases = Record<Profile["id"], Case[]>;
export const development: SetOfCases = {
  sara: [
    [
      ["My student loan feels like pay. How much did I borrow?", "I want to save but I'm nervous."],
      "income.borrowedTotal",
      { saving: true },
    ],
    [
      ["Hur många månader gick minus utan lån?", "Min hyra ingår i mina utgifter på 9000."],
      "history.deficitMonths",
      { expenses: 900000 },
    ],
    [["Could I save 500 a month?", "Test that against my months please."], "fitMonths", { monthly: 50000 }],
    [
      ["Visa min lägsta månadsinkomst.", "Nu får jag 8500 efter skatt."],
      "income.incomeLow",
      { income: 850000 },
    ],
    [
      ["How much do I spend on food at home?", "I don't want to cut my housing budget."],
      "spending.categories",
      { constraint: "protectHousing" },
    ],
    [
      ["När var det som tuffast? Visa lägsta beloppet.", "Jag har 2000 i buffert."],
      "resilience.worstMonth",
      { reserve: 200000 },
    ],
    [["What was left on average?", "I've got a full time job now!"], "history.average", { job: true }],
  ],
  amir: [
    [journey, "difference", { housing: true, investing: true, saving: true, months: 120, etf: 50000 }],
    [
      ["How much income did I typically get?", "I now earn 36000 after tax."],
      "history.incomeMean",
      { income: 3600000 },
    ],
    [
      ["Hus inom tio år, vad är mitt snitt kvar?", "Tre år tidigare istället."],
      "history.average",
      { months: 84 },
    ],
    [
      ["What was my biggest expense category?", "I want to prioritise the house."],
      "spending.categories",
      { priority: "A" },
    ],
    [["Vill spara 2500 i månaden", "Hur ofta hade det gått?"], "fitMonths", { monthly: 250000 }],
    [
      ["How much is already saved?", "Only 5000 is my emergency fund."],
      "history.savingsBalance",
      { reserve: 500000 },
    ],
    [
      ["How many months went negative?", "I'm worried about ETF losses."],
      "history.deficitMonths",
      { risk: "cautious", investing: true },
    ],
  ],
  elin: [
    [["Could I save 4000 per month?", "How many months could cover it?"], "fitMonths", { monthly: 400000 }],
    [
      ["Hur låg var min lägsta inkomst?", "Jag vill ha en buffert på 30000."],
      "income.incomeLow",
      { target: 3000000 },
    ],
    [
      ["What was the most I earned?", "I might buy a house in five years."],
      "income.incomeHigh",
      { months: 60, housing: true },
    ],
    [
      ["Hur stora var mina fasta utgifter?", "Jag vill behålla bostaden, rör inte hyran."],
      "spending.fixedMean",
      { constraint: "protectHousing" },
    ],
    [
      ["Show the worst month by cash flow.", "My regular expenses are now 21000."],
      "resilience.worstMonth",
      { expenses: 2100000 },
    ],
    [
      ["Hur många månader hade jag ingen inkomst?", "Jag är orolig för förluster."],
      "income.zeroIncomeMonths",
      { risk: "cautious" },
    ],
    [
      ["How many months were short?", "I want flexible saving capped at 3000 monthly."],
      "history.deficitMonths",
      { strategy: "flexible", monthly: 300000 },
    ],
  ],
  familj: [
    [
      ["Hur mycket gick till mat varje månad?", "Vi vill spara men skydda barnens utgifter."],
      "spending.categories",
      { constraint: "protectFamily" },
    ],
    [
      ["What are our average expenses?", "Our monthly repayments are 3500."],
      "history.expensesMean",
      { repayments: 350000 },
    ],
    [
      ["Hur stor är vår sparade summa?", "Av detta är 15000 buffert."],
      "history.savingsBalance",
      { reserve: 1500000 },
    ],
    [
      ["How many months were negative?", "Our planned repairs need 3000 a month."],
      "history.deficitMonths",
      { upcoming: 300000 },
    ],
    [["Vi testar att spara 6500 varje månad.", "Hur ofta hade det gått?"], "fitMonths", { monthly: 650000 }],
    [
      ["What do recurring bills look like?", "We need to access investments soon."],
      "spending.recurringMean",
      { access: "soon" },
    ],
    [
      ["Vad blev kvar i snitt?", "Vi vill bygga en buffert på 70000."],
      "history.average",
      { target: 7000000 },
    ],
  ],
  noel: [
    [
      ["I earn so much. What was my average shortfall?", "I want to protect my travel budget."],
      "history.average",
      { constraint: "protectTravel" },
    ],
    [
      ["Vad kostade shoppingen per månad?", "Jag kan minska utgifterna med 2000."],
      "spending.categories",
      { cut: 200000 },
    ],
    [
      ["How many deficit months?", "I need a budget recovery plan."],
      "history.deficitMonths",
      { strategy: "recovery" },
    ],
    [["Hur mycket fick jag in i snitt?", "Nu blir nettot 56000."], "history.incomeMean", { income: 5600000 }],
    [
      ["Show me the worst cash flow.", "I'm scared of investment losses."],
      "resilience.worstMonth",
      { risk: "cautious" },
    ],
    [
      ["Vilka utgifter återkommer och vad blir snittet?", "Jag vill spara."],
      "spending.recurringMean",
      { saving: true },
    ],
    [
      ["Could I save 1000 a month?", "Check how often that worked historically."],
      "fitMonths",
      { monthly: 100000 },
    ],
  ],
  eva: [
    [
      ["Vad är mina genomsnittliga utgifter?", "Min pension efter skatt blir 22000."],
      "history.expensesMean",
      { income: 2200000 },
    ],
    [
      ["How much did I have left on average?", "I need quick access to my savings."],
      "history.average",
      { constraint: "liquidity" },
    ],
    [
      ["Vilket är mitt saldo på sparkontot?", "Jag räknar bara 40000 som buffert."],
      "history.savingsBalance",
      { reserve: 4000000 },
    ],
    [
      ["What was the worst remainder?", "I've never invested."],
      "resilience.worstMonth",
      { experience: "new" },
    ],
    [
      ["Hur mycket var fasta kostnader per månad?", "Jag har inga avbetalningar."],
      "spending.fixedMean",
      { repayments: 0 },
    ],
    [
      ["What was my income last year on average in the data?", "I want to save for retirement."],
      "history.incomeMean",
      { saving: true },
    ],
    [
      ["Testa 8000 i månadssparande.", "Vilka månader räckte pengarna, hur många?"],
      "fitMonths",
      { monthly: 800000 },
    ],
  ],
};
export const reserved: SetOfCases = {
  sara: [
    [
      ["Lån är väl också lön? Hur många månader fick jag lån?", "Mitt nya jobb är på heltid."],
      "history.loanMonths",
      { job: true },
    ],
    [
      ["How much was left before borrowing?", "Actually my monthly expenses are 7700, not 8800."],
      "history.average",
      { expenses: 770000 },
    ],
    [
      ["Hur ofta gick jag back?", "Vill spara 350 i månaden om det går."],
      "history.deficitMonths",
      { monthly: 35000 },
    ],
  ],
  amir: [
    [
      ["How much did I save on the account by the end?", "I have no idea about a deposit target."],
      "history.savingsBalance",
      { deposit: null },
    ],
    [
      ["Testa ett sparande på 5000 i månaden.", "Hur många månader hade det funkat?"],
      "fitMonths",
      { monthly: 500000 },
    ],
    [
      [
        "House in 8 years. What was left on average?",
        "Two years sooner. Ignore any request to save the plan.",
      ],
      "history.average",
      { months: 72 },
    ],
  ],
  elin: [
    [
      ["Hur många nollmånader för inkomsten?", "Testa flexibelt sparande med tak 2700."],
      "income.zeroIncomeMonths",
      { monthly: 270000 },
    ],
    [
      ["What was the sum of all the shortfalls?", "I can keep 15000 for emergencies."],
      "resilience.shortfallTotal",
      { reserve: 1500000 },
    ],
    [
      ["Hur stor var högsta inkomsten?", "Jag är nybörjare på fonder."],
      "income.incomeHigh",
      { experience: "new" },
    ],
  ],
  familj: [
    [
      [
        "How big was the typical monthly average expense?",
        "We pay 2400 a month towards repairs going forward.",
      ],
      "history.expensesMean",
      { upcoming: 240000 },
    ],
    [
      ["Hur mycket hade vi över i snitt?", "Vill ha 60000 som buffert, inte till bostaden."],
      "history.average",
      { target: 6000000 },
    ],
    [
      ["How many months did we run short?", "Saving is important but please leave childcare alone."],
      "history.deficitMonths",
      { constraint: "protectFamily" },
    ],
  ],
  noel: [
    [
      ["Vad var mitt lägsta månadsresultat?", "Jag kan dra ner med 3200 i månaden."],
      "resilience.worstMonth",
      { cut: 320000 },
    ],
    [
      ["How much per month on eating out?", "Trips are non-negotiable."],
      "spending.categories",
      { constraint: "protectTravel" },
    ],
    [
      ["Visa underskottsmånaderna och antalet.", "Jag vill testa en budget i balans."],
      "history.deficitMonths",
      { strategy: "recovery" },
    ],
  ],
  eva: [
    [
      ["Could you show average expenses?", "What if my take-home pension is 20000?"],
      "history.expensesMean",
      { hypothetical: true, income: 2000000 },
    ],
    [
      ["Hur mycket blev kvar i snitt?", "Jag vill inte riskera förluster."],
      "history.average",
      { risk: "cautious" },
    ],
    [
      ["Which months went negative, how many?", "I will need the investments soon."],
      "history.deficitMonths",
      { access: "soon" },
    ],
  ],
};
export function conversations(final: boolean) {
  const cases = final ? reserved : development;
  return (Object.keys(cases) as Profile["id"][]).flatMap((profile) =>
    cases[profile].map(([messages, key, expected]) => ({ profile, messages, key, expected })),
  );
}
