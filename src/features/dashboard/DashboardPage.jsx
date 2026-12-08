import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/StateViews'
import { useSettings } from '../../settings/SettingsContext'
import { getMonthOptions } from '../../utils/dashboard'
import BudgetSnapshot from './BudgetSnapshot'
import ExpenseBreakdownChart from './ExpenseBreakdownChart'
import IncomeExpenseChart from './IncomeExpenseChart'
import MonthSelect from './MonthSelect'
import RecentTransactions from './RecentTransactions'
import RecurringSnapshot from './RecurringSnapshot'
import SummaryCards from './SummaryCards'
import TopSpendingCategories from './TopSpendingCategories'
import UpcomingBills from './UpcomingBills'
import { useDashboard } from './useDashboard'

export default function DashboardPage() {
  const monthOptions = useMemo(() => getMonthOptions(), [])
  const { settings } = useSettings()
  const [month, setMonth] = useState(() => monthOptions[settings.preferences.dashboardRange === 'PREVIOUS_MONTH' ? 1 : 0].value)
  const dashboard = useDashboard(month)

  let content
  if (dashboard.loading) content = <LoadingState label="Loading dashboard..." />
  else if (dashboard.error) content = <ErrorState message={dashboard.error} onRetry={dashboard.reload} />
  else if (dashboard.isEmpty) {
    content = (
      <div className="card">
        <EmptyState
          title="No transactions yet"
          description="Add your first transaction to see your dashboard."
          action={
            <Link to="/transactions" className="mt-2 text-sm font-medium text-emerald-700 hover:underline">
              Go to transactions
            </Link>
          }
        />
      </div>
    )
  } else {
    content = (
      <div className="space-y-6">
        <SummaryCards summary={dashboard.summary} />
        <div className="grid gap-6 xl:grid-cols-2">
          <IncomeExpenseChart data={dashboard.monthlyComparison} />
          <ExpenseBreakdownChart breakdown={dashboard.expenseBreakdown} />
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          <BudgetSnapshot overview={dashboard.budgetOverview} categoryById={dashboard.categoryById} />
          <TopSpendingCategories items={dashboard.topSpending} />
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          <UpcomingBills overview={dashboard.billsOverview} />
          <RecurringSnapshot summary={dashboard.recurringSummary} />
        </div>
        <RecentTransactions
          transactions={dashboard.recentTransactions}
          categoryById={dashboard.categoryById}
          accountById={dashboard.accountById}
        />
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Your finances at a glance"
        action={<MonthSelect value={month} options={monthOptions} onChange={setMonth} />}
      />
      {content}
    </>
  )
}
