CREATE TABLE "BatchYieldWeighIn" (
    "id" UUID PRIMARY KEY,
    "meat" "RawMeatKind" NOT NULL,
    "reference" VARCHAR(80) NOT NULL,
    "rawMg" INTEGER NOT NULL,
    "finishedMg" INTEGER,
    "openedById" TEXT NOT NULL,
    "closedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "measuredAt" TIMESTAMP(3),
    CONSTRAINT "BatchYieldWeighIn_weight_check" CHECK ("rawMg" BETWEEN 1 AND 100000000
        AND ("finishedMg" IS NULL OR "finishedMg" BETWEEN 0 AND "rawMg")),
    CONSTRAINT "BatchYieldWeighIn_complete_check" CHECK (("finishedMg" IS NULL) = ("measuredAt" IS NULL)
        AND ("closedById" IS NULL) = ("measuredAt" IS NULL))
);

CREATE INDEX "BatchYieldWeighIn_meat_measuredAt_id_idx" ON "BatchYieldWeighIn"("meat", "measuredAt", "id");
CREATE INDEX "BatchYieldWeighIn_measuredAt_createdAt_id_idx" ON "BatchYieldWeighIn"("measuredAt", "createdAt", "id");
