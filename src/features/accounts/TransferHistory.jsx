import { ArrowRight, Trash2 } from 'lucide-react'
import { EmptyState } from '../../components/ui/StateViews'
import { formatCurrency, formatDate } from '../../utils/finance'

const VISIBLE_COUNT = 10

export default function TransferHistory({ transfers, accountById, onDelete }) {
  const nameOf = (id) => accountById.get(id)?.name ?? 'Unknown account'

  return (
    <section className="card">
      <div className="p-5 pb-2">
        <h2 className="font-semibold text-navy-900">Transfers</h2>
        <p className="text-sm text-navy-500">Money moved between your accounts. Not counted as income or expenses.</p>
      </div>
      {transfers.length === 0 ? (
        <EmptyState title="No transfers yet" />
      ) : (
        <ul className="divide-y divide-navy-100">
          {transfers.slice(0, VISIBLE_COUNT).map((transfer) => (
            <li key={transfer.id} className="flex items-center gap-3 px-5 py-3">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 text-sm font-medium text-navy-900">
                  <span>{nameOf(transfer.fromAccountId)}</span>
                  <ArrowRight className="h-4 w-4 text-navy-400" aria-label="to" />
                  <span>{nameOf(transfer.toAccountId)}</span>
                </p>
                <p className="truncate text-xs text-navy-500">
                  {formatDate(transfer.date)}
                  {transfer.description && ` · ${transfer.description}`}
                </p>
              </div>
              <span className="shrink-0 text-sm font-medium text-navy-900">{formatCurrency(transfer.amount)}</span>
              <button
                type="button"
                onClick={() => onDelete(transfer)}
                aria-label="Delete transfer"
                className="rounded p-1.5 text-navy-400 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {transfers.length > VISIBLE_COUNT && (
        <p className="border-t border-navy-100 px-5 py-3 text-xs text-navy-500">
          Showing latest {VISIBLE_COUNT} of {transfers.length} transfers
        </p>
      )}
    </section>
  )
}
