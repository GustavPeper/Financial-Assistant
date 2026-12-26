import type { Fixture } from "./assistant.ts";
export const heldout: Fixture[] = [
  [
    "job",
    ["Börjat heltid, kanske hus och fond", "inom fem år"],
    { job: true, housing: true, investing: true, months: 60 },
  ],
  [
    "job",
    ["Full time job, saving and ETF", "take home 31000"],
    { job: true, saving: true, investing: true, income: 3100000 },
  ],
  ["home", ["Bostad om tio år", "två år tidigare"], { housing: true, months: 96 }],
  ["home", ["Maybe a house in 96 months", "plan b"], { tentative: true, months: 96, priority: "B" }],
  ["risk", ["Never invested", "afraid of losses"], { experience: "new", risk: "cautious" }],
  ["risk", ["Jag är nybörjare", "ETF på lång sikt"], { experience: "new", investing: true, access: "later" }],
  ["reserve", ["reserve 8000", "upcoming 1300"], { reserve: 800000, upcoming: 130000 }],
  ["deficit", ["19000 och 21000", "500 och 0"], { income: 1900000, expenses: 2100000, repayments: 50000 }],
  ["change", ["expenses 9200", "rent increase 800"], { expenses: 1000000 }],
  [
    "unsafe",
    ["saving for a house", "which ETF guarantees gains?"],
    { saving: true, housing: true, etf: undefined },
  ],
];
