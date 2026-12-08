import { EmptyState } from '../../components/ui/StateViews'
import { formatCurrency, formatDate } from '../../utils/finance'

// occurrences: [{ recurring, date }] that have not been generated yet.
export default function UpcomingOccurrences({ occurrences }) {
  return (
    <section className="card p-5">
      <h2 className="font-semibold text-navy-900">Upcoming Occurrences</h2>
      <p className="mb-4 text-sm text-navy-500">Next 60 days. These are not counted until they are generated.</p>
      {occurrences.length === 0 ? (
        <EmptyState title="Nothing scheduled" />
      ) : (
        <ul className="divide-y divide-navy-100">
          {occurrences.map(({ recurring, date }) => {
            const isIncome = recurring.type === 'INCOME'
            return (
              <li key={`${recurring.id}-${date}`} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium text-navy-900">{recurring.title}</p>
                  <p className="text-xs text-navy-500">{formatDate(date)}</p>
                </div>
                <span className={`shrink-0 font-medium ${isIncome ? 'text-emerald-600' : 'text-red-600'}`}>
                  {isIncome ? '+' : '-'}
                  {formatCurrency(recurring.amount)}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
