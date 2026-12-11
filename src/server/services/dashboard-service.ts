import { sumAccountBalances } from '@/domain/account';
import { startOfMonthOffset, today } from '@/domain/dates';
import { sumMonthlyInstallments } from '@/domain/financial-health';
import { buildDailyFlows, buildMonthlyFlows, sumMonthCardExpenses, summarizePeriod } from '@/domain/transaction';
import { APP_CURRENCY } from '@/lib/config';
import { listDebtAlerts, listInstallmentSources } from './debt-service';
import { listAccountsWithBalance } from './money-account-service';
import { listTransactionsSince } from './transaction-service';

const DAILY_CHART_DAYS = 7;
const MONTHLY_CHART_MONTHS = 6;

export async function getDashboardData(userId: string, referenceDay: Date = today()) {
  const chartWindowStart = startOfMonthOffset(referenceDay, -(MONTHLY_CHART_MONTHS - 1));

  const [accounts, transactions, debtAlerts, installmentSources] = await Promise.all([
    listAccountsWithBalance(userId),
    listTransactionsSince(userId, chartWindowStart),
    listDebtAlerts(userId, referenceDay),
    listInstallmentSources(userId),
  ]);

  return {
    balance: sumAccountBalances(accounts, APP_CURRENCY),
    accounts,
    summary: summarizePeriod(transactions, referenceDay),
    monthCardExpenses: sumMonthCardExpenses(transactions, referenceDay),
    dailyFlows: buildDailyFlows(transactions, referenceDay, DAILY_CHART_DAYS),
    monthlyFlows: buildMonthlyFlows(transactions, referenceDay, MONTHLY_CHART_MONTHS),
    debtAlerts,
    monthlyInstallments: sumMonthlyInstallments(installmentSources, referenceDay),
    nextMonthInstallments: sumMonthlyInstallments(installmentSources, referenceDay, 1),
  };
}
