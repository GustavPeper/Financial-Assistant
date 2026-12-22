export { monthlyTotals } from "./finance.ts";

function profile<T extends string>(id: T, name: string, city: string, focus: string, opening: number, savings: number, amount: number, horizonMonths: number, risk: "LOW" | "MEDIUM" | "HIGH" = "LOW") {
  return { id, name, city, focus, openingOre: opening * 100, savingsOre: savings * 100, amountOre: amount * 100, horizonMonths, risk };
}
export const profiles = [
  profile("sara", "Sara", "Uppsala", "Student med CSN", 13500, 4500, 8500, 18),
  profile("amir", "Amir", "Malmö", "Fast anställning", 23500, 35000, 35000, 120, "MEDIUM"),
  profile("elin", "Elin", "Umeå", "Frilansare", 42000, 61000, 12000, 84, "HIGH"),
  profile("familj", "Liv och Max", "Örebro", "Två barn och villa", 54000, 98000, 55000, 24),
  profile("noel", "Noel", "Stockholm", "Hög lön och mycket resor", 55000, 215000, 20000, 36, "HIGH"),
  profile("eva", "Eva", "Västerås", "Nära pension", 30000, 382000, 95000, 42)
];
export type Profile = typeof profiles[number];
export type Entry = {
  id: string;
  profileId: string;
  bookedOn: Date;
  amountOre: number;
  kind: string;
  category: string;
  description: string;
  merchant: string;
  fixed: boolean;
  saving: boolean;
  link: string;
};
// Each budget contains housing, groceries, dining, transport, shopping and automatic savings in SEK.
const plans = {
  sara: [5250, 2600, 650, 590, 500, 250], amir: [10300, 3900, 2150, 1020, 2200, 6000],
  elin: [9100, 3700, 1800, 1020, 1850, 2600], familj: [11600, 11900, 2800, 4700, 4300, 4400],
  noel: [18800, 5300, 10600, 3750, 12900, 1000], eva: [5700, 4100, 1300, 1450, 1900, 6800]
};

export function ledger(id: Profile["id"]) {
  const [home, food, dining, travel, shopping, saving] = plans[id];
  const rows: Entry[] = [];
  let state = 1337 + id.charCodeAt(0) * 603 + id.length;
  const random = () => ((state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296);
  const pick = (list: string[]) => list[Math.floor(random() * list.length)];
  const family = id === "familj", student = id === "sara", rich = id === "noel";
  for (let i = 0; i < 36; i++) {
    const m = i % 12, year = Math.floor(i / 12), summer = m === 6 || m === 7;
    let seq = 0;
    function add(day: number, merchant: string, category: string, sek: number, kind = "expense", fixed = false, link = "", savings = false) {
      const key = id + "-" + String(i).padStart(2, "0") + "-" + String(++seq).padStart(3, "0");
      const bookedOn = new Date(Date.UTC(2023, i, day));
      if (kind === "income" || kind === "loan")
        while ([0, 6].includes(bookedOn.getUTCDay()))
          bookedOn.setUTCDate(bookedOn.getUTCDate() - 1);
      rows.push({ profileId: id, id: key, bookedOn, merchant, category, kind, fixed, link, saving: savings,
        description: (kind === "expense" ? (fixed ? "Autogiro " : "Kortköp ") : kind === "refund" ? "Retur " : "") + merchant,
        amountOre: Math.round(sek * 100) });
      return key;
    }
    function transfer(sek: number) {
      const key = "pair-" + id + "-" + i + "-" + seq;
      add(26, "Överföring sparkonto", "Överföring", -sek, "transfer", false, key);
      add(26, "Överföring lönekonto", "Överföring", sek, "transfer", false, key, true);
    }
    if (student) {
      if (summer)
        add(25, "Sommarjobb", "Lön", 16400 + year * 360, "income");
      else {
        add(25, "CSN bidrag", "Bidrag", 3660 + year * 120, "income");
        add(25, "CSN lån", "Studielån", 8400 + year * 280, "loan");
      }
    }
    else if (id === "elin") {
      if (i % 6 !== 3)
        add(8 + Math.floor(random() * 17), "Eget uttag efter skatt", "Arvode", 15000 + Math.floor(random() * 19500), "income");
      if (i % 6 === 4)
        add(27, "Försenat arvode", "Arvode", 24500, "income");
    }
    else {
      const pay = family ? 31200 : rich ? 56600 : id === "eva" ? 29100 : 32000;
      add(25, "Löneinsättning", "Lön", pay + year * 780, "income");
      if (family) {
        add(25, "Löneinsättning Max", "Lön", 24800 + year * 610, "income");
        add(20, "Försäkringskassan", "Barnbidrag", 2650, "income");
      }
    }
    add(28, family ? "Bolåneränta" : id === "eva" ? "Bostadsrättsförening" : "Hyresavi", "Boende", -home - year * 190, "expense", true);
    if (family) {
      add(28, "Amortering", "Bolån", -4500, "principal");
      add(27, "Örebro kommun", "Barnomsorg", -2150, "expense", true);
    }
    add(4, "Folksam", "Försäkring", -(student ? 119 : family ? 1350 : 480), "expense", true);
    add(16, "Vattenfall", "El", -Math.round((family ? 1350 : student ? 180 : 490) * ([0, 1, 11].includes(m) ? 1.8 : 0.72 + random() * .4)));
    add(11, "Spotify", "Abonnemang", -119, "expense", true);
    add(6, "Telia", "Abonnemang", student ? -199 : -449, "expense", true);
    if (!student)
      add(14, "Netflix", "Abonnemang", -149, "expense", true);
    if (rich)
      for (const service of ["SATS", "Viaplay", "Max"])
        add(9, service, "Abonnemang", -499, "expense", true);
    function split(total: number, n: number, category: string, stores: string[]) {
      for (let j = 0; j < n; j++) {
        const merchant = pick(stores), cost = total / n * (0.42 + random() * 1.16);
        const key = add(1 + Math.floor(random() * 28), merchant, category, -cost);
        if (category === "Shopping" && j === 0 && i % 5 === 2)
          add(28, merchant, category, cost, "refund", false, key);
      }
    }
    split(food * (1 + (family ? .14 : .035) * year) * (m === 11 ? 1.31 : 1), family ? 24 : 14, "Livsmedel", ["ICA Kvantum", "Willys", "Coop", "Hemköp"]);
    split(dining * (id === "amir" ? 1 + i * .024 : 1), rich ? 22 : student ? 4 : 9, "Utemat", ["Foodora", "Espresso House", "MAX", "Wolt", "Kvarterskrogen"]);
    split(shopping * (m === 11 ? 2.1 : 1) * (rich ? 1 + i * .009 : 1), rich ? 12 : 5, "Shopping", ["H&M", "Clas Ohlson", "Åhléns", "Stadium", "IKEA"]);
    split(travel, 4, "Transport", family || rich || id === "eva" ? ["Circle K", "OKQ8", "EasyPark"] : ["SJ", student ? "UL" : id === "elin" ? "Ultra" : "Skånetrafiken"]);
    if (m === 6 || m === 11)
      add(12, "SJ och boende", "Resor", -(student ? 1500 : family ? 12500 : rich ? 21600 : 5700) - year * 320);
    if (i === 8 || i === 30)
      add(13, family ? "Bilverkstad" : "Folktandvården", "Oförutsett", family ? -14600 : student ? -1950 : -5150);
    transfer(rich && i % 3 === 2 ? -17100 : id === "elin" && i % 6 === 3 ? -9000 : saving);
  }
  return rows.sort((a, b) => a.bookedOn.getTime() - b.bookedOn.getTime() || a.id.localeCompare(b.id));
}
