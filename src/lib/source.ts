import "server-only";
import { database } from "./db";
import { ledger, type Profile } from "./demo";

export async function source(profile: Profile) {
  if (!process.env.DATABASE_URL)
    return { ...profile, transactions: ledger(profile.id) };
  return database().demoProfile.findUnique({ where: { id: profile.id }, include: { transactions: true } });
}
