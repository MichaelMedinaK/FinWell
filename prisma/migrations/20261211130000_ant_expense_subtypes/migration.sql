-- Gastos hormiga: opciones de sistema informativas (equivalen a DEFAULT_TRANSACTION_SUBTYPES en src/domain/transaction.ts)
INSERT INTO "TransactionSubtype" ("id", "type", "code", "label", "requiresDescription", "isSystem", "sortOrder") VALUES
    ('subtype_expense_ant_cash', 'EXPENSE', 'ANT_CASH', 'Gasto hormiga (pagado al momento)', true, true, 5),
    ('subtype_expense_ant_card', 'EXPENSE', 'ANT_CARD', 'Gasto hormiga con tarjeta (a pagar el próximo mes)', true, true, 6)
ON CONFLICT ("type", "code") DO NOTHING;
