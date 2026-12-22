ALTER TABLE "DemoProfile" ADD "openingOre" INTEGER NOT NULL DEFAULT 0, ADD "savingsOre" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Transaction" ADD "id" TEXT, ADD "kind" TEXT, ADD "merchant" TEXT NOT NULL DEFAULT '',
  ADD "description" TEXT NOT NULL DEFAULT '', ADD "fixed" BOOLEAN NOT NULL DEFAULT false,
  ADD "saving" BOOLEAN NOT NULL DEFAULT false, ADD "link" TEXT NOT NULL DEFAULT '';
UPDATE "Transaction" SET "id" = "bookedOn"::text || '-' || "category",
  "kind" = CASE WHEN "amountOre" > 0 THEN 'income' ELSE 'expense' END;
ALTER TABLE "Transaction" DROP CONSTRAINT "Transaction_pkey",
  ALTER "id" SET NOT NULL, ALTER "kind" SET NOT NULL, ADD PRIMARY KEY ("profileId","id"),
  ADD CONSTRAINT valid_kind CHECK (
    ("kind" IN ('income','refund','loan') AND "amountOre">0)
    OR ("kind" IN ('expense','principal') AND "amountOre"<0)
    OR ("kind"='transfer' AND "link"<>''));
CREATE INDEX "Transaction_profileId_bookedOn_idx" ON "Transaction"("profileId","bookedOn");
