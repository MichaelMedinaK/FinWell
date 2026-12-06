import { toDateKey, today } from '@/domain/dates';
import { AccountsPanel } from '@/components/accounts/AccountsPanel';
import { BalanceReminderCard } from '@/components/accounts/BalanceReminderCard';
import { TransactionForm } from '@/components/transactions/TransactionForm';
import { AlertsPanel } from '@/components/alerts/AlertsPanel';
import { BalanceCard } from '@/components/dashboard/BalanceCard';
import { DashboardTour } from '@/components/dashboard/DashboardTour';
import { DebtLoadIndicator } from '@/components/dashboard/DebtLoadIndicator';
import { FlowChart } from '@/components/dashboard/FlowChart';
import { FlowSummaryCard } from '@/components/dashboard/FlowSummaryCard';
import { QuickAddTransactionButton } from '@/components/dashboard/QuickAddTransactionButton';
import { PageHeader } from '@/components/ui/PageHeader';
import { requireCompleteUser } from '@/server/auth/session';
import { getDashboardData } from '@/server/services/dashboard-service';
import { listTransactionSubtypes } from '@/server/services/transaction-subtype-service';

export default async function DashboardPage() {
  const user = await requireCompleteUser();
  const [dashboard, subtypes] = await Promise.all([getDashboardData(user.id), listTransactionSubtypes()]);
  const { balance, summary, dailyFlows, monthlyFlows, debtAlerts, monthlyInstallments, accounts, debtOptions, balanceReminder } = dashboard;

  return (
    <div className="space-y-6">
      <PageHeader title="Bienestar financiero" description="Tu resumen de entradas, salidas y pagos próximos." action={<DashboardTour userId={user.id} />} />

      <BalanceReminderCard reminder={balanceReminder} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,380px)_1fr]">
        <div className="order-2 space-y-6 lg:order-1">
          <TransactionForm defaultDate={toDateKey(today())} accounts={accounts} debts={debtOptions} subtypes={subtypes} />
          <AccountsPanel accounts={accounts} />
        </div>

        <div className="order-1 space-y-6 lg:order-2">
          <div className="grid gap-4 xl:grid-cols-3">
            <BalanceCard balance={balance} monthNet={summary.month.net} />
            <div className="xl:col-span-2">
              <FlowSummaryCard today={summary.today} month={summary.month} />
            </div>
          </div>

          <AlertsPanel alerts={debtAlerts} showViewAllLink />

          {user.monthlyIncome !== null && (
            <DebtLoadIndicator monthlyIncome={user.monthlyIncome} monthlyInstallments={monthlyInstallments} />
          )}

          <div data-tour="charts" className="space-y-6">
            <FlowChart title="Últimos 7 días" flows={dailyFlows} granularity="day" />
            <FlowChart title="Últimos 6 meses" flows={monthlyFlows} granularity="month" />
          </div>
        </div>
      </div>

      <QuickAddTransactionButton />
    </div>
  );
}
