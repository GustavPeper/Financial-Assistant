import "dotenv/config";
import assert from "node:assert/strict";
import { createClient } from "../src/lib/client";
import { ledger, profiles } from "../src/lib/demo";

const url = process.env.DATABASE_URL;
if (!url || !["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname)) {
  throw new Error("Verify requires a local DATABASE_URL.");
}

const db = createClient(url);
try {
  for (const profile of profiles) {
    const { transactions, ...stored } = await db.demoProfile.findUniqueOrThrow({
      where: { id: profile.id },
      include: { transactions: { orderBy: [{ bookedOn: "asc" }, { id: "asc" }] } },
    });
    assert.deepEqual(stored, profile);
    const expected = ledger(profile.id).sort((a, b) => a.bookedOn.getTime() - b.bookedOn.getTime());
    assert.deepEqual(transactions, expected);
    console.log("Verified", profile.id, transactions.length, "postings");
  }
} finally {
  await db.$disconnect();
}
