import { TrendingDown, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatCurrency } from '../../utils/finance'

export default function RecurringSnapshot({ summary }) {
  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-navy-900">Recurring</h2>
          <p className="text-sm text-navy-500">Active items, as monthly amounts</p>
        </div>
        <Link to="/recurring" className="text-sm font-medium text-emerald-700 hover:underline">Manage</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg bg-emerald-50 p-4">
          <p className="flex items-center gap-1.5 text-xs text-emerald-700"><TrendingUp className="h-4 w-4" /> Income</p>
          <p className="mt-1 text-lg font-semibold text-navy-900">{formatCurrency(summary.incomePerMonth)}</p>
        </div>
        <div className="rounded-lg bg-red-50 p-4">
          <p className="flex items-center gap-1.5 text-xs text-red-700"><TrendingDown className="h-4 w-4" /> Expenses</p>
          <p className="mt-1 text-lg font-semibold text-navy-900">{formatCurrency(summary.expensePerMonth)}</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-navy-500">
        {summary.activeCount} active{summary.pausedCount > 0 && `, ${summary.pausedCount} paused`}. Counted in your figures only once generated.
      </p>
    </section>
  )
}
