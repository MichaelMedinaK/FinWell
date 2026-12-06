-- AlterTable
ALTER TABLE "User" ADD COLUMN "role" TEXT NOT NULL DEFAULT 'USER';

-- CreateTable
CREATE TABLE "TransactionSubtype" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "requiresDescription" BOOLEAN NOT NULL DEFAULT true,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TransactionSubtype_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TransactionSubtype_type_code_key" ON "TransactionSubtype"("type", "code");

-- Opciones iniciales (equivalen a DEFAULT_TRANSACTION_SUBTYPES en src/domain/transaction.ts)
INSERT INTO "TransactionSubtype" ("id", "type", "code", "label", "requiresDescription", "isSystem", "sortOrder") VALUES
    ('subtype_expense_daily', 'EXPENSE', 'DAILY', 'Gasto diario', true, false, 1),
    ('subtype_expense_debt_payment', 'EXPENSE', 'DEBT_PAYMENT', 'Pago de deuda agendada', false, true, 2),
    ('subtype_expense_fixed', 'EXPENSE', 'FIXED', 'Gasto fijo (luz, agua, arriendo…)', true, false, 3),
    ('subtype_expense_other', 'EXPENSE', 'OTHER', 'Otro gasto', true, false, 4),
    ('subtype_income_fixed', 'INCOME', 'FIXED', 'Sueldo', false, false, 1),
    ('subtype_income_variable', 'INCOME', 'VARIABLE', 'Ingreso informal', true, false, 2),
    ('subtype_income_other', 'INCOME', 'OTHER', 'Otro ingreso', true, false, 3);
