export type Suggestion = { monthly?: number; months?: number; target?: number };

export function purpose(text: string) {
  if (/buffert|emergency|reserv/i.test(text)) return "din buffert";
  if (/resa|semester|trip|vacation|travel/i.test(text)) return "resan";
  if (/bostad|lägenhet|kontantinsats|hus\b|house|apartment/i.test(text)) return "bostaden";
  if (/\b(bil|bilen|car)\b/i.test(text)) return "bilen";
}

export function amount(input: string) {
  if (!/^\s*\d+(?:[ \u00a0]\d{3})*(?:[.,]\d{1,2})?\s*$/.test(input)) return;
  const clean = input.trim().replace(/\s/g, "").replace(",", ".");
  const ore = Math.round(Number(clean) * 100);
  if (ore > 0 && ore <= 10_000_000_000) return ore;
}

const counts: Record<string, number> = {
  en:1, ett:1, one:1, två:2, two:2, tre:3, three:3, fyra:4, four:4,
  fem:5, five:5, sex:6, six:6, sju:7, åtta:8, nio:9, tio:10, tolv:12, twelve:12,
};
const period = new RegExp(String.raw`(?<![\p{L}\d.,-])(\d+|${Object.keys(counts).join("|")})\s*(år|years?|månader|månad|months?)(?!\p{L})`, "iu");

export function duration(text: string) {
  const match = period.exec(text.toLowerCase().replace(/\ba year\b/g, "one year"));
  if (!match) return;
  const n = (counts[match[1]] ?? Number(match[1])) * (/år|year/.test(match[2]) ? 12 : 1);
  if (n >= 1 && n <= 600) return n;
}

const sum = /(?<![\d.,\-−])\d+(?:[ \u00a0]\d{3})*(?:[.,]\d{1,2})?(?![\d.,]\d)/g;
export function quotedPosition(text: string, quote: string, used: Set<number>) {
  const candidates = /^\d[\d ., ]*$/.test(quote)
    ? text.matchAll(sum)
    : text.matchAll(/[\p{L}]+|\d+/gu);
  for (const match of candidates) {
    const index = match.index;
    if (!used.has(index) && (match[0] === quote || (quote.startsWith(match[0] + " ") &&
        text.startsWith(quote, index) && duration(quote)))) return index;
  }
}
export function quotedAmount(text: string, quote: string) {
  if (text.match(sum)?.includes(quote)) return amount(quote);
}
const monthly = /^\s*(?:kr(?:onor)?|sek)?\s*(?:i månaden|varje månad|per månad|\/mån|monthly|a month|per month|\/month)/i;

export function readPrompt(text: string): Suggestion {
  const months = duration(text);
  const result: Suggestion = months ? { months } : {};
  if (/\b(inte|eller|can't|cannot|or)\b|[-−]\s*\d/i.test(text)) return result;
  const rest = text.toLowerCase().replace(period, s => " ".repeat(s.length));
  for (const match of rest.matchAll(sum)) {
    const value = amount(match[0]);
    if (!value) continue;
    const before = rest.slice(0, match.index);
    const after = rest.slice(match.index + match[0].length);
    if (monthly.test(after) && !/(?:lön|tjänar|inkomst|hyra|utgifter|earn|salary|rent)\D{0,16}$/.test(before)) {
      if (result.monthly) return months ? { months } : {};
      result.monthly = value;
    } else if (/(?:mål|goal|spara ihop|save up|totalt|behöver)\D{0,14}$/.test(before) ||
      (months && /^\s*(?:kr|sek)?\s*(?:på|inom|in|by)\s/.test(after))) {
      result.target = value;
    } else if (/(?:månadsspara|spara|save|lägga undan|kvar|över)\s*$/.test(before) ||
      /^\s*(?:kr|sek)?\s*(?:kvar|över)/.test(after) || (!before.trim() && /^\s*(?:kr|sek)?\s*$/.test(after))) {
      result.monthly = value;
    }
  }
  return result;
}
