import { ArrowDownCircle, ArrowUpCircle, Pencil, Trash2 } from 'lucide-react'
import Badge from '../../components/ui/Badge'
import { TRANSACTION_TYPE_LABELS, TRANSACTION_TYPES } from '../../models/transaction'
import { formatCurrency, formatDate } from '../../utils/finance'

const statusTone = { completed: 'success', pending: 'warning', failed: 'danger' }

function TypeLabel({ type }) {
  const isIncome = type === TRANSACTION_TYPES.INCOME
  const Icon = isIncome ? ArrowUpCircle : ArrowDownCircle
  return (
    <span className={`inline-flex items-center gap-1.5 ${isIncome ? 'text-emerald-600' : 'text-red-600'}`}>
      <Icon className="h-4 w-4" />
      {TRANSACTION_TYPE_LABELS[type] ?? type}
    </span>
  )
}

export default function TransactionTable({
  transactions,
  categoryById,
  accountById,
  onEdit,
  onDelete,
  showAccount = true,
  showStatus = false,
}) {
  const hasActions = Boolean(onEdit && onDelete)

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-navy-100 text-navy-500">
          <tr>
            <th className="px-4 py-3 font-medium">Title</th>
            <th className="hidden px-4 py-3 font-medium sm:table-cell">Category</th>
            {showAccount && <th className="hidden px-4 py-3 font-medium lg:table-cell">Account</th>}
            <th className="hidden px-4 py-3 font-medium sm:table-cell">Date</th>
            <th className="hidden px-4 py-3 font-medium md:table-cell">Type</th>
            {showStatus && <th className="hidden px-4 py-3 font-medium md:table-cell">Status</th>}
            <th className="px-4 py-3 text-right font-medium">Amount</th>
            {hasActions && <th className="px-4 py-3"><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-navy-100">
          {transactions.map((t) => {
            const status = t.status ?? 'completed'
            const categoryName = categoryById.get(t.categoryId)?.name ?? 'Uncategorized'
            const isIncome = t.type === TRANSACTION_TYPES.INCOME
            return (
              <tr key={t.id} className="hover:bg-navy-50/60">
                <td className="px-4 py-3">
                  <p className="font-medium text-navy-900">{t.title}</p>
                  <p className="text-xs text-navy-500 sm:hidden">
                    {categoryName} · {formatDate(t.date)}
                  </p>
                </td>
                <td className="hidden px-4 py-3 sm:table-cell">{categoryName}</td>
                {showAccount && <td className="hidden px-4 py-3 lg:table-cell">{accountById.get(t.accountId)?.name ?? 'Unknown'}</td>}
                <td className="hidden whitespace-nowrap px-4 py-3 sm:table-cell">{formatDate(t.date)}</td>
                <td className="hidden px-4 py-3 md:table-cell"><TypeLabel type={t.type} /></td>
                {showStatus && (
                  <td className="hidden px-4 py-3 md:table-cell">
                    <Badge tone={statusTone[status] ?? 'neutral'}>{status}</Badge>
                  </td>
                )}
                <td className={`whitespace-nowrap px-4 py-3 text-right font-medium ${isIncome ? 'text-emerald-600' : 'text-red-600'}`}>
                  {isIncome ? '+' : '-'}
                  {formatCurrency(t.amount)}
                </td>
                {hasActions && (
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button type="button" onClick={() => onEdit(t)} aria-label={`Edit ${t.title}`} className="rounded p-1.5 text-navy-400 hover:bg-navy-100 hover:text-navy-700">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => onDelete(t)} aria-label={`Delete ${t.title}`} className="rounded p-1.5 text-navy-400 hover:bg-red-50 hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
