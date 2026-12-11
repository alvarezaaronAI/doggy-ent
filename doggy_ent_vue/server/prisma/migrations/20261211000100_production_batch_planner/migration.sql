CREATE TYPE "RawMeatKind" AS ENUM ('CHICKEN', 'BEEF', 'LAMB');

CREATE TABLE "RawMeatReceipt" (
    "id" UUID PRIMARY KEY,
    "requestHash" CHAR(64) NOT NULL,
    "meat" "RawMeatKind" NOT NULL,
    "supplier" VARCHAR(120) NOT NULL,
    "lot" VARCHAR(80) NOT NULL,
    "receivedOn" DATE NOT NULL,
    "receivedMg" INTEGER NOT NULL,
    "remainingMg" INTEGER NOT NULL,
    "purchaseCents" INTEGER NOT NULL,
    "postedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RawMeatReceipt_weight_check" CHECK ("receivedMg" > 0 AND "remainingMg" BETWEEN 0 AND "receivedMg"),
    CONSTRAINT "RawMeatReceipt_cost_check" CHECK ("purchaseCents" >= 0)
);

CREATE TABLE "ProductionBatch" (
    "id" UUID PRIMARY KEY,
    "requestHash" CHAR(64) NOT NULL,
    "meat" "RawMeatKind" NOT NULL,
    "productName" TEXT NOT NULL,
    "finishedMg" INTEGER NOT NULL,
    "retainedMg" INTEGER NOT NULL,
    "retainedCostCents" INTEGER NOT NULL,
    "packedMg" INTEGER NOT NULL,
    "inputMg" INTEGER NOT NULL,
    "meatCostCents" INTEGER NOT NULL,
    "packagingCents" INTEGER NOT NULL,
    "laborCents" INTEGER NOT NULL,
    "otherCents" INTEGER NOT NULL,
    "postedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProductionBatch_weight_check" CHECK ("packedMg" > 0 AND "retainedMg" >= 0
        AND "packedMg"::BIGINT + "retainedMg" <= "finishedMg" AND "finishedMg" <= "inputMg"),
    CONSTRAINT "ProductionBatch_cost_check" CHECK (LEAST("retainedCostCents", "meatCostCents",
        "packagingCents", "laborCents", "otherCents") >= 0 AND ("retainedMg" > 0 OR "retainedCostCents" = 0))
);

CREATE TABLE "ProductionBatchInput" (
    "batchId" UUID NOT NULL,
    "receiptId" UUID NOT NULL,
    "usedMg" INTEGER NOT NULL,
    "costCents" INTEGER NOT NULL,
    CONSTRAINT "ProductionBatchInput_pkey" PRIMARY KEY ("batchId", "receiptId"),
    CONSTRAINT "ProductionBatchInput_values_check" CHECK ("usedMg" > 0 AND "costCents" >= 0),
    CONSTRAINT "ProductionBatchInput_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "ProductionBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ProductionBatchInput_receiptId_fkey" FOREIGN KEY ("receiptId") REFERENCES "RawMeatReceipt"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "ProductionBatchOutput" (
    "id" TEXT PRIMARY KEY,
    "batchId" UUID NOT NULL,
    "variantId" TEXT,
    "sku" TEXT NOT NULL,
    "size" TEXT NOT NULL,
    "bags" INTEGER NOT NULL,
    "packedMg" INTEGER NOT NULL,
    "costCents" INTEGER NOT NULL,
    "catalogPriceCents" INTEGER NOT NULL,
    CONSTRAINT "ProductionBatchOutput_values_check" CHECK ("bags" > 0 AND "packedMg" >= "bags"
        AND "costCents" >= 0 AND "catalogPriceCents" >= 0),
    CONSTRAINT "ProductionBatchOutput_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "ProductionBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ProductionBatchOutput_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "RawMeatReceipt_meat_receivedOn_idx" ON "RawMeatReceipt"("meat", "receivedOn");
CREATE INDEX "RawMeatReceipt_createdAt_id_idx" ON "RawMeatReceipt"("createdAt", "id");
CREATE INDEX "ProductionBatch_createdAt_id_idx" ON "ProductionBatch"("createdAt", "id");
CREATE INDEX "ProductionBatch_meat_createdAt_id_idx" ON "ProductionBatch"("meat", "createdAt", "id");
CREATE INDEX "ProductionBatchInput_receiptId_idx" ON "ProductionBatchInput"("receiptId");
CREATE INDEX "ProductionBatchOutput_variantId_idx" ON "ProductionBatchOutput"("variantId");
CREATE UNIQUE INDEX "ProductionBatchOutput_batchId_sku_key" ON "ProductionBatchOutput"("batchId", "sku");
