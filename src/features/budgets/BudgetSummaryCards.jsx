import { AlertTriangle, Gauge, PiggyBank, Receipt, Wallet } from 'lucide-react'
import SummaryCard from '../../components/ui/SummaryCard'

const formatPercent = (value) => `${Math.round(value)}%`

export default function BudgetSummaryCards({ summary }) {
  const budgetsLabel = `${summary.count} ${summary.count === 1 ? 'budget' : 'budgets'}`

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <SummaryCard label="Total Budget" value={summary.totalBudget} icon={PiggyBank} hint={budgetsLabel} />
      <SummaryCard label="Amount Spent" value={summary.totalSpent} icon={Receipt} hint="Against budgeted categories" />
      <SummaryCard
        label="Remaining"
        value={summary.remaining}
        icon={Wallet}
        hint={summary.remaining < 0 ? 'Overall over budget' : 'Left to spend'}
      />
      <SummaryCard label="Utilization" value={summary.utilization} icon={Gauge} formatValue={formatPercent} hint="Of total budget" />
      <SummaryCard
        label="Over Budget"
        value={summary.overCount}
        icon={AlertTriangle}
        formatValue={String}
        hint={summary.overCount === 1 ? 'category exceeded' : 'categories exceeded'}
      />
    </div>
  )
}
