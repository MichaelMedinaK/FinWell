import { startOfMonthOffset, today } from '@/domain/dates';
import { sumMonthlyInstallments } from '@/domain/financial-health';
import { buildDailyFlows, buildMonthlyFlows, summarizePeriod } from '@/domain/transaction';
import { listDebtAlerts, listInstallmentSources } from './debt-service';
import { listAccountsWithBalance } from './money-account-service';
import { getCurrentBalance, listTransactionsSince } from './transaction-service';

const DAILY_CHART_DAYS = 7;
const MONTHLY_CHART_MONTHS = 6;

export async function getDashboardData(userId: string, referenceDay: Date = today()) {
  const chartWindowStart = startOfMonthOffset(referenceDay, -(MONTHLY_CHART_MONTHS - 1));

  const [balance, accounts, transactions, debtAlerts, installmentSources] = await Promise.all([
    getCurrentBalance(userId),
    listAccountsWithBalance(userId),
    listTransactionsSince(userId, chartWindowStart),
    listDebtAlerts(userId, referenceDay),
    listInstallmentSources(userId),
  ]);

  return {
    balance,
    accounts,
    summary: summarizePeriod(transactions, referenceDay),
    dailyFlows: buildDailyFlows(transactions, referenceDay, DAILY_CHART_DAYS),
    monthlyFlows: buildMonthlyFlows(transactions, referenceDay, MONTHLY_CHART_MONTHS),
    debtAlerts,
    monthlyInstallments: sumMonthlyInstallments(installmentSources, referenceDay),
    nextMonthInstallments: sumMonthlyInstallments(installmentSources, referenceDay, 1),
  };
}
