import Badge from '../../components/ui/Badge'
import { EmptyState } from '../../components/ui/StateViews'
import { BUDGET_STATUS, BUDGET_STATUS_TONE } from '../../utils/budgets'
import { formatCurrency } from '../../utils/finance'

const statusLabel = { [BUDGET_STATUS.WARNING]: 'Near limit', [BUDGET_STATUS.EXCEEDED]: 'Over budget' }

export default function TopSpendingCategories({ items, title = 'Top Spending Categories', subtitle = 'For the selected month' }) {
  const max = items[0]?.value ?? 0

  return (
    <section className="card p-5">
      <h2 className="font-semibold text-navy-900">{title}</h2>
      <p className="mb-4 text-sm text-navy-500">{subtitle}</p>

      {items.length === 0 ? (
        <EmptyState title="No expenses to show" />
      ) : (
        <ul className="space-y-4">
          {items.map((item) => (
            <li key={item.id}>
              <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="truncate font-medium text-navy-800">{item.name}</span>
                  {statusLabel[item.budgetStatus] && (
                    <Badge tone={BUDGET_STATUS_TONE[item.budgetStatus]}>{statusLabel[item.budgetStatus]}</Badge>
                  )}
                </span>
                <span className="shrink-0 font-medium text-navy-900">{formatCurrency(item.value)}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-navy-100">
                <div className="h-full rounded-full" style={{ width: `${(item.value / max) * 100}%`, backgroundColor: item.color }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
