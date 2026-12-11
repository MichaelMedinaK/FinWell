import { AlertsPanel } from '@/components/alerts/AlertsPanel';
import { BalanceCard } from '@/components/dashboard/BalanceCard';
import { DashboardTour } from '@/components/dashboard/DashboardTour';
import { DebtLoadIndicator } from '@/components/dashboard/DebtLoadIndicator';
import { FlowChart } from '@/components/dashboard/FlowChart';
import { FlowSummaryCard } from '@/components/dashboard/FlowSummaryCard';
import { PageHeader } from '@/components/ui/PageHeader';
import { requireCompleteUser } from '@/server/auth/session';
import { getDashboardData } from '@/server/services/dashboard-service';

export default async function DashboardPage() {
  const user = await requireCompleteUser();
  const { balance, accounts, summary, monthCardExpenses, dailyFlows, monthlyFlows, debtAlerts, monthlyInstallments, nextMonthInstallments } = await getDashboardData(user.id);

  return (
    <div className="space-y-6">
      <PageHeader title="Bienestar financiero" description="Tu resumen de entradas, salidas y pagos próximos." />
      <DashboardTour userId={user.id} />

      <div className="grid gap-4 xl:grid-cols-3">
        <BalanceCard accounts={accounts} balance={balance} monthDebts={monthlyInstallments} />
        <div className="xl:col-span-2">
          <FlowSummaryCard income={summary.month.income} expense={summary.month.expense} cardExpense={monthCardExpenses} />
        </div>
      </div>

      <AlertsPanel alerts={debtAlerts} showViewAllLink />

      {user.monthlyIncome !== null && (
        <DebtLoadIndicator monthlyIncome={user.monthlyIncome} monthlyInstallments={monthlyInstallments} nextMonthInstallments={nextMonthInstallments} />
      )}

      <div data-tour="charts" className="grid gap-6 lg:grid-cols-2">
        <FlowChart title="Últimos 7 días" flows={dailyFlows} granularity="day" />
        <FlowChart title="Últimos 6 meses" flows={monthlyFlows} granularity="month" />
      </div>
    </div>
  );
}
