import { CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import ProgressBar from '../../components/ui/ProgressBar'
import { EmptyState } from '../../components/ui/StateViews'
import { BUDGET_STATUS_TONE, getBudgetStatus } from '../../utils/budgets'
import { formatCurrency } from '../../utils/finance'

export default function BudgetSnapshot({ overview, categoryById }) {
  const { summary, exceeded } = overview
  const tone = BUDGET_STATUS_TONE[getBudgetStatus(summary.utilization)]

  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-navy-900">Monthly Budget</h2>
          <p className="text-sm text-navy-500">Spending against budget</p>
        </div>
        <Link to="/budgets" className="text-sm font-medium text-emerald-700 hover:underline">
          Manage
        </Link>
      </div>

      {summary.count === 0 ? (
        <EmptyState title="No budgets for this month" description="Set limits to track your spending." />
      ) : (
        <>
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs text-navy-500">Spent</p>
              <p className="text-xl font-semibold text-navy-900">{formatCurrency(summary.totalSpent)}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-navy-500">Budget</p>
              <p className="text-xl font-semibold text-navy-900">{formatCurrency(summary.totalBudget)}</p>
            </div>
          </div>
          <div className="mt-3">
            <ProgressBar percent={summary.utilization} tone={tone} label="Overall budget used" />
            <p className="mt-1.5 text-xs text-navy-500">{Math.round(summary.utilization)}% of budget used</p>
          </div>

          <h3 className="mb-2 mt-5 text-sm font-semibold text-navy-900">Over budget</h3>
          {exceeded.length === 0 ? (
            <p className="flex items-center gap-1.5 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> All categories are within their limits
            </p>
          ) : (
            <ul className="divide-y divide-navy-100">
              {exceeded.map((p) => (
                <li key={p.budget.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="truncate text-navy-700">{categoryById.get(p.budget.categoryId)?.name ?? 'Unknown'}</span>
                  <span className="shrink-0 font-medium text-red-600">
                    {p.overspent > 0 ? `+${formatCurrency(p.overspent)} over` : 'Limit reached'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
