CREATE TYPE "Risk" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

CREATE TABLE "DemoProfile" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "amountOre" INTEGER NOT NULL CHECK ("amountOre" >= 0),
    "horizonMonths" INTEGER NOT NULL CHECK ("horizonMonths" > 0),
    "risk" "Risk" NOT NULL,
    "focus" TEXT NOT NULL
);

CREATE TABLE "Transaction" (
    "profileId" TEXT NOT NULL REFERENCES "DemoProfile"("id") ON DELETE CASCADE,
    "bookedOn" DATE NOT NULL,
    "category" TEXT NOT NULL,
    "amountOre" INTEGER NOT NULL CHECK ("amountOre" <> 0),
    PRIMARY KEY ("profileId", "bookedOn", "category")
);

-- Access only through the server role. No anonymous Supabase Data API policies.
ALTER TABLE "DemoProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Transaction" ENABLE ROW LEVEL SECURITY;
