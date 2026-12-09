import { format, parseISO } from 'date-fns'
import Badge from '../../components/ui/Badge'
import ProgressBar from '../../components/ui/ProgressBar'
import { EmptyState } from '../../components/ui/StateViews'
import { BUDGET_PERIODS } from '../../models/budget'
import { BUDGET_STATUS, BUDGET_STATUS_TONE } from '../../utils/budgets'
import { formatCurrency } from '../../utils/finance'

const statusLabel = { NORMAL: 'On track', WARNING: 'Near limit', EXCEEDED: 'Over budget' }

const periodLabel = (budget) =>
  budget.period === BUDGET_PERIODS.YEARLY ? String(budget.year) : format(parseISO(budget.startDate), 'MMM yyyy')

export default function BudgetAnalysisTable({ progress, categoryById }) {
  return (
    <section className="card">
      <div className="p-5 pb-2">
        <h2 className="font-semibold text-navy-900">Budget Details</h2>
        <p className="text-sm text-navy-500">Budgets overlapping the selected period, most utilized first.</p>
      </div>
      {progress.length === 0 ? (
        <EmptyState title="No budgets in this period" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-navy-100 text-navy-500">
              <tr>
                <th className="px-5 py-3 font-medium">Budget</th>
                <th className="px-5 py-3 text-right font-medium">Allocated</th>
                <th className="px-5 py-3 text-right font-medium">Spent</th>
                <th className="px-5 py-3 text-right font-medium">Remaining</th>
                <th className="min-w-40 px-5 py-3 font-medium">Utilization</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-100">
              {progress.map((p) => (
                <tr key={p.budget.id}>
                  <td className="px-5 py-3">
                    <p className="font-medium text-navy-900">{categoryById.get(p.budget.categoryId)?.name ?? 'Unknown'}</p>
                    <p className="text-xs text-navy-500">{periodLabel(p.budget)}</p>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">{formatCurrency(p.budget.amount)}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">{formatCurrency(p.spent)}</td>
                  <td className={`whitespace-nowrap px-5 py-3 text-right font-medium ${p.remaining < 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                    {p.remaining < 0 ? `-${formatCurrency(-p.remaining)}` : formatCurrency(p.remaining)}
                  </td>
                  <td className="px-5 py-3">
                    <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-navy-900">{Math.round(p.percent)}%</span>
                      {p.status !== BUDGET_STATUS.NORMAL && <Badge tone={BUDGET_STATUS_TONE[p.status]}>{statusLabel[p.status]}</Badge>}
                    </div>
                    <ProgressBar percent={p.percent} tone={BUDGET_STATUS_TONE[p.status]} label="Budget used" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
