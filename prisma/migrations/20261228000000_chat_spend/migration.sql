CREATE TABLE "ChatSpend" (
 "month" TEXT PRIMARY KEY,
 "committedMicro" BIGINT NOT NULL DEFAULT 0,
 "inputTokens" BIGINT NOT NULL DEFAULT 0,
 "outputTokens" BIGINT NOT NULL DEFAULT 0
);
