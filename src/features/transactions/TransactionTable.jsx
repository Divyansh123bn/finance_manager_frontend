import { Pencil, Trash2 } from 'lucide-react'
import Badge from '../../components/ui/Badge'
import { formatCurrency, formatDate } from '../../utils/finance'

const statusTone = { completed: 'success', pending: 'warning', failed: 'danger' }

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
        <thead className="border-b border-slate-200 text-slate-500">
          <tr>
            <th className="px-4 py-3 font-medium">Date</th>
            <th className="px-4 py-3 font-medium">Description</th>
            <th className="hidden px-4 py-3 font-medium sm:table-cell">Category</th>
            {showAccount && <th className="hidden px-4 py-3 font-medium md:table-cell">Account</th>}
            {showStatus && <th className="hidden px-4 py-3 font-medium md:table-cell">Type</th>}
            {showStatus && <th className="hidden px-4 py-3 font-medium sm:table-cell">Status</th>}
            <th className="px-4 py-3 text-right font-medium">Amount</th>
            {hasActions && <th className="px-4 py-3"><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {transactions.map((t) => {
            const status = t.status ?? 'completed'
            return (
              <tr key={t.id}>
                <td className="whitespace-nowrap px-4 py-3">{formatDate(t.date)}</td>
                <td className="px-4 py-3">{t.description}</td>
                <td className="hidden px-4 py-3 sm:table-cell">{categoryById.get(t.categoryId)?.name ?? 'Uncategorized'}</td>
                {showAccount && <td className="hidden px-4 py-3 md:table-cell">{accountById.get(t.accountId)?.name ?? 'Unknown'}</td>}
                {showStatus && (
                  <td className="hidden px-4 py-3 md:table-cell">
                    <Badge tone={t.type === 'income' ? 'success' : 'neutral'}>{t.type}</Badge>
                  </td>
                )}
                {showStatus && (
                  <td className="hidden px-4 py-3 sm:table-cell">
                    <Badge tone={statusTone[status] ?? 'neutral'}>{status}</Badge>
                  </td>
                )}
                <td className={`whitespace-nowrap px-4 py-3 text-right font-medium ${t.type === 'income' ? 'text-emerald-600' : 'text-red-600'}`}>
                  {t.type === 'income' ? '+' : '-'}
                  {formatCurrency(t.amount)}
                </td>
                {hasActions && (
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button type="button" onClick={() => onEdit(t)} aria-label={`Edit ${t.description}`} className="rounded p-1.5 text-slate-500 hover:bg-slate-100">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => onDelete(t)} aria-label={`Delete ${t.description}`} className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600">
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
