-- Repara gastos mensuales que quedaron "pagados" por completo y luego recibieron más meses, que no se mostraban.
-- Se reabren dejando como pagado solo el mes en que se marcaron. Solo afecta a los que tienen un fin posterior a ese mes.
INSERT INTO "DebtMonth" ("id", "debtId", "month", "amount", "paidAmount", "checkedAmount", "paidAt")
SELECT 'reopen_' || "id", "id", date_trunc('month', "paidAt"), "totalAmount", "totalAmount", "totalAmount", "paidAt"
FROM "Debt"
WHERE "type" = 'MONTHLY_RECURRING' AND "paidAt" IS NOT NULL AND "endMonth" > date_trunc('month', "paidAt")
ON CONFLICT ("debtId", "month") DO UPDATE
SET "paidAmount" = "DebtMonth"."amount",
    "checkedAmount" = "DebtMonth"."checkedAmount" + "DebtMonth"."amount" - "DebtMonth"."paidAmount",
    "paidAt" = EXCLUDED."paidAt"
WHERE "DebtMonth"."paidAt" IS NULL;

-- El próximo vencimiento pasa al mes siguiente al pagado.
UPDATE "Debt"
SET "paidAt" = NULL,
    "dueDate" = CASE
      WHEN date_trunc('month', "dueDate") <= date_trunc('month', "paidAt") THEN "dueDate" + make_interval(months =>
        (EXTRACT(YEAR FROM "paidAt")::int - EXTRACT(YEAR FROM "dueDate")::int) * 12
        + EXTRACT(MONTH FROM "paidAt")::int - EXTRACT(MONTH FROM "dueDate")::int + 1)
      ELSE "dueDate"
    END
WHERE "type" = 'MONTHLY_RECURRING' AND "paidAt" IS NOT NULL AND "endMonth" > date_trunc('month', "paidAt");
