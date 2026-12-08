import { CalendarDays, PiggyBank, Percent, Receipt, TrendingUp } from 'lucide-react'
import SummaryCard from '../../components/ui/SummaryCard'

const formatRate = (value) => (value === null ? '—' : `${value.toFixed(1)}%`)

export default function OverviewCards({ overview }) {
  const monthsLabel = `${overview.monthCount} ${overview.monthCount === 1 ? 'month' : 'months'}`

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <SummaryCard label="Total Income" value={overview.income} icon={TrendingUp} hint={monthsLabel} />
      <SummaryCard label="Total Expenses" value={overview.expenses} icon={Receipt} hint={monthsLabel} />
      <SummaryCard
        label="Net Savings"
        value={overview.net}
        icon={PiggyBank}
        hint={overview.net < 0 ? 'Spending exceeded income' : 'Income minus expenses'}
      />
      <SummaryCard
        label="Savings Rate"
        value={overview.savingsRate}
        icon={Percent}
        formatValue={formatRate}
        hint={overview.savingsRate === null ? 'No income in this period' : 'Share of income saved'}
      />
      <SummaryCard
        label="Avg Monthly Expenses"
        value={overview.averageMonthlyExpenses}
        icon={CalendarDays}
        hint={`Over ${overview.elapsedMonths} ${overview.elapsedMonths === 1 ? 'month' : 'months'}`}
      />
    </div>
  )
}
