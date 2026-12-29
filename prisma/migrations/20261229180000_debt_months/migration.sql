-- AlterTable
ALTER TABLE "Debt" ADD COLUMN     "endMonth" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "DebtMonth" (
    "id" TEXT NOT NULL,
    "debtId" TEXT NOT NULL,
    "month" TIMESTAMP(3) NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "paidAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "checkedAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "paidAt" TIMESTAMP(3),

    CONSTRAINT "DebtMonth_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DebtMonth_debtId_month_key" ON "DebtMonth"("debtId", "month");

-- AddForeignKey
ALTER TABLE "DebtMonth" ADD CONSTRAINT "DebtMonth_debtId_fkey" FOREIGN KEY ("debtId") REFERENCES "Debt"("id") ON DELETE CASCADE ON UPDATE CASCADE;
