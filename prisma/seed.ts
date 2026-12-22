import "dotenv/config";
import { createClient } from "../src/lib/client";
import { profiles, ledger } from "../src/lib/demo";

const url = process.env.DIRECT_URL;
if (!url || new URL(url).pathname !== "/financial_assistant" || new URL(url).search || !["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname)) {
  throw new Error("Seed requires a local DIRECT_URL.");
}
const db = createClient(url);
try {
  await db.$transaction(async (tx) => {
    for (const profile of profiles) {
      await tx.demoProfile.upsert({ where: { id: profile.id }, create: profile, update: profile });
      await tx.transaction.deleteMany({ where: { profileId: profile.id } });
      await tx.transaction.createMany({ data: ledger(profile.id) });
    }
  }, {timeout: 60000});
  console.log("Seeded six fictional Swedish profiles for 2023–2025.");
} finally {
  await db.$disconnect();
}
