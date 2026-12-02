ALTER TABLE "Order"
    ADD COLUMN "stripeFinancialSnapshot" JSONB,
    ADD COLUMN "stripeFinancialRevision" INTEGER NOT NULL DEFAULT 0;
